import { useEffect, useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useNavigate, useParams, useSearchParams } from "react-router-dom";
import { Loader } from "./Loader";
import { ProductCard } from "./ProductCard";
import { useTranslation } from "../i18n/index";
import axiosInstance from "../Config/axios";
import { useCart } from "../context/CartContext";
import { useLangPath } from "../hooks/useLangPath";

const getProductSizes = (product) => {
  const category = String(product?.category || "").toLowerCase();

  if (category.includes("running") || category.includes("racing")) {
    return ["US 7", "US 8", "US 9", "US 10", "US 11", "US 12"];
  }

  if (category.includes("lifestyle")) {
    return ["US 6", "US 7", "US 8", "US 9", "US 10", "US 11"];
  }

  return ["US 6", "US 7", "US 8", "US 9", "US 10", "US 11", "US 12"];
};

const normalizeCollection = (payload) => {
  if (Array.isArray(payload)) return payload;
  if (Array.isArray(payload?.data)) return payload.data;
  return [];
};

function DetailInfoCard({ title, text }) {
  return (
    <article className="glass-panel rounded-[1.75rem] border border-white/70 p-6 shadow-[0_20px_60px_-40px_rgba(0,0,0,0.55)] dark:border-white/10">
      <h3 className="text-lg font-black tracking-tight text-black dark:text-white">
        {title}
      </h3>
      <p className="mt-3 text-sm leading-6 text-gray-600 dark:text-gray-400">
        {text}
      </p>
    </article>
  );
}

export function ProductDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { t } = useTranslation();
  const { addItem } = useCart();
  const [searchParams, setSearchParams] = useSearchParams();
  const selectedSize = searchParams.get("size");
  const [addedToCart, setAddedToCart] = useState(false);
  const withLang = useLangPath();

  const { data, isLoading } = useQuery({
    queryKey: ["product-detail", id],
    queryFn: async () => {
      const [productRes, productsRes] = await Promise.all([
        axiosInstance.get(`/products/${id}`),
        axiosInstance.get("/products"),
      ]);

      return {
        product: productRes.data?.data ?? productRes.data ?? null,
        products: normalizeCollection(productsRes.data),
      };
    },
  });

  const product = data?.product ?? null;
  const products = useMemo(() => data?.products ?? [], [data?.products]);

  useEffect(() => {
    const cachedCard = document.querySelector(`[data-product-id="${id}"]`);
    if (cachedCard) {
      cachedCard.style.opacity = "";
      cachedCard.style.transform = "";
    }
  }, [id]);

  const handleAddToCart = () => {
    if (!selectedSize) {
      const sizeSection = document.querySelector("[data-section='sizes']");
      if (sizeSection) {
        sizeSection.classList.add(
          "ring-2",
          "ring-red-400",
          "ring-offset-4",
          "rounded-lg",
        );
        setTimeout(() => {
          sizeSection.classList.remove(
            "ring-2",
            "ring-red-400",
            "ring-offset-4",
            "rounded-lg",
          );
        }, 1500);
      }
      return;
    }
    addItem(product, selectedSize);
    setAddedToCart(true);
    setTimeout(() => setAddedToCart(false), 2000);
  };

  const productName = product?.name || product?.title || "Nike Apparel";
  const sizes = getProductSizes(product);

  const relatedProducts = useMemo(() => {
    if (!product) return [];

    return products
      .filter((item) => item.id !== product.id)
      .sort((a, b) => {
        const categoryScore =
          Number(String(b.category).toLowerCase() === String(product.category).toLowerCase()) -
          Number(String(a.category).toLowerCase() === String(product.category).toLowerCase());

        if (categoryScore !== 0) return categoryScore;

        return (b.rating || 0) - (a.rating || 0);
      })
      .slice(0, 4);
  }, [product, products]);

  const detailCards = [
    {
      title: t.detail.highlights,
      text: t.detail.overviewText,
    },
    {
      title: t.detail.deliveryTitle,
      text: t.detail.deliveryText,
    },
    {
      title: t.detail.detailPanelTitle,
      text: t.detail.detailPanelText,
    },
  ];

  const featureBullets = [
    {
      title: t.detail.highlightSoft,
      text: t.detail.highlightSoftText,
    },
    {
      title: t.detail.highlightStyle,
      text: t.detail.highlightStyleText,
    },
    {
      title: t.detail.highlightWear,
      text: t.detail.highlightWearText,
    },
  ];

  if (isLoading) return <Loader />;

  if (!product)
    return (
      <div className="flex min-h-screen items-center justify-center bg-white dark:bg-gray-950">
        <p className="font-sans text-gray-500 dark:text-gray-400">
          {t.detail.notFound}
        </p>
      </div>
    );

  return (
    <div className="min-h-screen bg-white pt-[127px] transition-colors duration-300 dark:bg-gray-950">
      <div className="mx-auto max-w-7xl px-6 py-6 md:px-10">
        <button
          onClick={() => navigate(withLang("/"))}
          className="group flex items-center gap-2 font-sans text-sm text-gray-500 transition-colors hover:text-black dark:text-gray-400 dark:hover:text-white"
        >
          <svg
            className="h-4 w-4 transition-transform group-hover:-translate-x-1"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={1.5}
              d="M15 19l-7-7 7-7"
            />
          </svg>
          {t.detail.back}
        </button>
      </div>

      <div className="mx-auto max-w-7xl px-6 pb-24 md:px-10">
        <div className="grid grid-cols-1 gap-12 lg:grid-cols-[1.02fr_0.98fr] lg:gap-20">
          <div className="animate-fade-up-1">
            <div className="glass-panel flex aspect-square items-center justify-center overflow-hidden rounded-[2rem] border border-white/70 p-8 shadow-[0_30px_80px_-52px_rgba(0,0,0,0.65)] dark:border-white/10">
              <img
                src={product.image}
                alt={productName}
                className="h-full w-full object-contain p-4"
              />
            </div>
            <div className="mt-4 flex gap-3">
              {[1, 2, 3].map((i) => (
                <div
                  key={i}
                  className="glass-panel flex h-20 w-20 items-center justify-center rounded-xl border border-white/60 transition-all hover:-translate-y-0.5 hover:ring-2 hover:ring-black dark:border-white/10 dark:hover:ring-white"
                >
                  <img
                    src={product.image}
                    alt={productName}
                    className="h-full w-full object-contain p-2"
                  />
                </div>
              ))}
            </div>

            <div className="mt-8 grid gap-4 sm:grid-cols-3">
              {featureBullets.map((item, index) => (
                <div
                  key={item.title}
                  className="glass-panel rounded-[1.5rem] border border-white/70 p-5 dark:border-white/10"
                  style={{ animationDelay: `${index * 0.15}s` }}
                >
                  <p className="text-sm font-semibold text-black dark:text-white">
                    {item.title}
                  </p>
                  <p className="mt-2 text-xs leading-5 text-gray-500 dark:text-gray-400">
                    {item.text}
                  </p>
                </div>
              ))}
            </div>
          </div>

          <div className="animate-fade-up-2">
            <span className="mb-4 inline-block rounded-sm bg-orange-500 px-2 py-0.5 font-sans text-[10px] font-semibold uppercase tracking-wide text-white">
              {t.detail.justIn}
            </span>

            <h1 className="mb-1 text-3xl font-black leading-none tracking-tight text-black dark:text-white md:text-5xl">
              {productName}
            </h1>
            <p className="mb-1 font-sans text-sm text-gray-500 dark:text-gray-400">
              {product.category}
            </p>
            <p className="mb-6 font-sans text-sm text-gray-400 dark:text-gray-500">
              {t.detail.oneColour} • {t.detail.oneSizeSet}
            </p>
            <p className="mb-8 font-display text-3xl font-bold text-black dark:text-white">
              ${product.price}
            </p>

            <div className="glass-panel mb-8 flex flex-wrap items-center gap-4 rounded-2xl border border-white/70 px-4 py-3 text-sm text-gray-600 dark:border-white/10 dark:text-gray-300">
              <span>{t.detail.rating}: {product.rating}</span>
              <span>{t.detail.stock}: {product.stock}</span>
            </div>

            {product.description && (
              <div className="mb-8 border-t border-gray-100 pt-6 dark:border-gray-800">
                <p className="mb-3 text-xs font-semibold uppercase tracking-[0.26em] text-gray-400 dark:text-gray-500">
                  {t.detail.overview}
                </p>
                <p className="font-sans text-sm leading-relaxed text-gray-600 dark:text-gray-400">
                  {product.description}
                </p>
              </div>
            )}

            <div data-section="sizes" className="mb-8 transition-all duration-300">
              <div className="mb-3 flex items-center justify-between">
                <p className="font-sans text-sm font-semibold text-black dark:text-white">
                  {t.detail.selectSize}
                </p>
                <span className="cursor-pointer font-sans text-xs text-gray-400 underline underline-offset-2 hover:text-black dark:hover:text-white">
                  {t.detail.sizeGuide}
                </span>
              </div>
              <div className="grid grid-cols-3 gap-2">
                {sizes.map((size) => (
                  <button
                    key={size}
                    onClick={() => {
                      const nextParams = new URLSearchParams(searchParams);
                      nextParams.set("size", size);
                      setSearchParams(nextParams, { replace: true });
                    }}
                    className={`rounded-lg border py-3 font-sans text-sm transition-all ${
                      selectedSize === size
                        ? "border-black bg-black text-white dark:border-white dark:bg-white dark:text-black"
                        : "border-gray-200 text-gray-700 hover:border-gray-400 dark:border-gray-700 dark:text-gray-300 dark:hover:border-gray-500"
                    }`}
                  >
                    {size}
                  </button>
                ))}
              </div>
            </div>

            <button
              onClick={handleAddToCart}
              className={`w-full rounded-full py-4 font-sans text-sm font-semibold transition-all duration-300 ${
                addedToCart
                  ? "bg-green-500 text-white"
                  : "bg-black text-white hover:bg-gray-800 dark:bg-white dark:text-black dark:hover:bg-gray-200"
              }`}
            >
              {addedToCart ? t.detail.addedToBag : t.detail.addToBag}
            </button>

            <button className="mt-3 w-full rounded-full border border-gray-300 py-4 font-sans text-sm font-semibold text-black transition-colors hover:border-black dark:border-gray-700 dark:text-white dark:hover:border-white">
              {t.detail.favourite}
            </button>

            <div className="mt-8 border-t border-gray-100 pt-6 dark:border-gray-800">
              <div className="space-y-4">
                {[
                  { icon: "🚚", label: t.detail.freeDelivery },
                  { icon: "📦", label: t.detail.freeReturns },
                ].map(({ icon, label }) => (
                  <div key={label} className="flex items-center gap-3">
                    <span className="text-lg">{icon}</span>
                    <span className="font-sans text-sm text-gray-600 dark:text-gray-400">
                      {label}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        <section className="mt-14 grid gap-5 md:grid-cols-3">
          {detailCards.map((card) => (
            <DetailInfoCard key={card.title} title={card.title} text={card.text} />
          ))}
        </section>

        <section className="mt-14 grid gap-8 lg:grid-cols-[0.9fr_1.1fr]">
          <div className="glass-panel rounded-[2rem] border border-white/70 p-7 shadow-[0_25px_70px_-48px_rgba(0,0,0,0.65)] dark:border-white/10">
            <p className="text-xs font-semibold uppercase tracking-[0.26em] text-gray-400 dark:text-gray-500">
              {t.detail.productStory}
            </p>
            <h2 className="mt-4 text-3xl font-black tracking-tight text-black dark:text-white">
              {productName}
            </h2>
            <p className="mt-4 max-w-xl text-sm leading-7 text-gray-600 dark:text-gray-400">
              {t.detail.productStoryText}
            </p>
          </div>

          <div className="glass-panel rounded-[2rem] border border-white/70 p-7 shadow-[0_25px_70px_-48px_rgba(0,0,0,0.65)] dark:border-white/10">
            <p className="text-xs font-semibold uppercase tracking-[0.26em] text-gray-400 dark:text-gray-500">
              {t.detail.recommendations}
            </p>
            <h2 className="mt-4 text-2xl font-black tracking-tight text-black dark:text-white">
              {t.detail.recommendationsText}
            </h2>
            <div className="mt-6 grid grid-cols-2 gap-4">
              {relatedProducts.map((item, index) => (
                <ProductCard
                  key={item.id}
                  product={item}
                  index={index}
                  badgeLabel={t.detail.justIn}
                />
              ))}
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
