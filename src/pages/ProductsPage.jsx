import { useCallback, useEffect, useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { useSearchParams } from "react-router-dom";
import { ProductCard } from "./ProductCard";
import { HeroBanner } from "./HeroBanner";
import { ProductGridSkeleton } from "./Loader";
import { useTranslation } from "../i18n/index";
import axiosInstance from "../Config/axios";

const PER_PAGE = 4;

const normalizeCollection = (payload) => {
  if (Array.isArray(payload)) return payload;
  if (Array.isArray(payload?.data)) return payload.data;
  return [];
};

const matchesSearch = (product, query) => {
  if (!query) return true;
  const haystack = [product.name, product.category, product.description]
    .filter(Boolean)
    .join(" ")
    .toLowerCase();
  return haystack.includes(query.toLowerCase());
};

const buildSalesMap = (orders) =>
  orders.reduce((acc, order) => {
    order.items?.forEach((item) => {
      acc[item.productId] = (acc[item.productId] || 0) + item.quantity;
    });
    return acc;
  }, {});

function SectionHeader({ title, description, actionLabel }) {
  return (
    <div className="mb-6 flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
      <div>
        <h3 className="text-2xl font-black tracking-tight text-black dark:text-white">
          {title}
        </h3>
        <p className="mt-2 max-w-2xl text-sm text-gray-500 dark:text-gray-400">
          {description}
        </p>
      </div>
      {actionLabel ? (
        <span className="inline-flex w-fit rounded-full border border-gray-200 px-4 py-2 text-xs font-semibold uppercase tracking-[0.2em] text-gray-500 dark:border-gray-800 dark:text-gray-400">
          {actionLabel}
        </span>
      ) : null}
    </div>
  );
}

export function ProductsPage() {
  const { t } = useTranslation();
  const [searchParams, setSearchParams] = useSearchParams();
  const page = Math.max(1, Number(searchParams.get("page")) || 1);
  const search = searchParams.get("q") || "";

  const updateParams = useCallback((updates) => {
    const nextParams = new URLSearchParams(searchParams);

    Object.entries(updates).forEach(([key, value]) => {
      if (value === "" || value === null || value === undefined) {
        nextParams.delete(key);
      } else {
        nextParams.set(key, String(value));
      }
    });

    setSearchParams(nextParams, { replace: true });
  }, [searchParams, setSearchParams]);

  const { data, isLoading } = useQuery({
    queryKey: ["storefront", "products", "orders"],
    queryFn: async () => {
      const [productsRes, ordersRes] = await Promise.all([
        axiosInstance.get("/products"),
        axiosInstance.get("/orders"),
      ]);

      return {
        products: normalizeCollection(productsRes.data),
        orders: normalizeCollection(ordersRes.data),
      };
    },
  });

  const products = useMemo(() => data?.products ?? [], [data?.products]);
  const orders = useMemo(() => data?.orders ?? [], [data?.orders]);

  const salesMap = useMemo(() => buildSalesMap(orders), [orders]);

  const filteredProducts = useMemo(
    () => products.filter((product) => matchesSearch(product, search.trim())),
    [products, search],
  );

  const totalItems = filteredProducts.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / PER_PAGE));
  const currentPage = Math.min(page, totalPages);

  const paginatedProducts = useMemo(() => {
    const start = (currentPage - 1) * PER_PAGE;
    return filteredProducts.slice(start, start + PER_PAGE);
  }, [currentPage, filteredProducts]);

  const bestSellerProducts = useMemo(
    () =>
      [...products]
        .sort((a, b) => {
          const salesDiff = (salesMap[b.id] || 0) - (salesMap[a.id] || 0);
          if (salesDiff !== 0) return salesDiff;
          return (b.rating || 0) - (a.rating || 0);
        })
        .slice(0, 4),
    [products, salesMap],
  );

  const newArrivalProducts = useMemo(
    () => [...products].sort((a, b) => b.id - a.id).slice(0, 4),
    [products],
  );

  const highlightStats = useMemo(
    () => [
      {
        value: `${bestSellerProducts.length}+`,
        title: t.products.statsTopSelling,
        text: t.products.statsTopSellingText,
      },
      {
        value: `${newArrivalProducts.length}`,
        title: t.products.statsFreshDrop,
        text: t.products.statsFreshDropText,
      },
      {
        value: `${PER_PAGE}/${totalItems || products.length || PER_PAGE}`,
        title: t.products.statsSmoothBrowse,
        text: t.products.statsSmoothBrowseText,
      },
    ],
    [
      bestSellerProducts.length,
      newArrivalProducts.length,
      products.length,
      t.products.statsFreshDrop,
      t.products.statsFreshDropText,
      t.products.statsSmoothBrowse,
      t.products.statsSmoothBrowseText,
      t.products.statsTopSelling,
      t.products.statsTopSellingText,
      totalItems,
    ],
  );

  useEffect(() => {
    if (page <= totalPages) return;
    updateParams({ page: totalPages });
  }, [page, totalPages, updateParams]);

  if (isLoading) return <ProductGridSkeleton />;

  return (
    <div className="bg-white transition-colors duration-300 dark:bg-gray-950">
      <HeroBanner />

      <div className="mx-auto max-w-7xl px-6 pb-24 pt-16 md:px-10">
        <div className="mb-8 flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <p className="mb-2 text-xs font-semibold uppercase tracking-[0.28em] text-gray-400 dark:text-gray-500">
              {t.products.featuredCollections}
            </p>
            <h2 className="text-2xl font-black tracking-tight text-black font-display dark:text-white md:text-4xl">
              {t.products.heading}
            </h2>
            <p className="mt-3 max-w-2xl text-sm text-gray-500 dark:text-gray-400">
              {t.products.featuredCollectionsText}
            </p>
          </div>

          <div className="glass-panel flex flex-col gap-3 rounded-[1.75rem] border border-white/70 p-4 shadow-[0_24px_60px_-48px_rgba(0,0,0,0.6)] dark:border-white/10 sm:flex-row sm:items-center">
            <input
              value={search}
              onChange={(event) =>
                updateParams({
                  q: event.target.value.trim() ? event.target.value : null,
                  page: 1,
                })
              }
              placeholder={t.products.searchPlaceholder}
              className="min-w-72 rounded-full border border-gray-200 bg-white/90 px-5 py-3 text-sm text-gray-700 outline-none transition focus:border-black dark:border-gray-700 dark:bg-gray-900 dark:text-white"
            />
            <div className="flex items-center gap-3">
              <span className="rounded-full border border-gray-200 px-4 py-2 text-xs font-semibold uppercase tracking-[0.18em] text-gray-500 dark:border-gray-700 dark:text-gray-400">
                {totalItems} {t.products.results}
              </span>
            </div>
          </div>
        </div>

        <div className="mb-12 grid gap-4 md:grid-cols-3">
          {highlightStats.map((item, index) => (
            <article
              key={item.title}
              className="glass-panel animate-float-soft rounded-[1.8rem] border border-white/70 p-6 shadow-[0_30px_80px_-52px_rgba(0,0,0,0.65)] dark:border-white/10"
              style={{ animationDelay: `${index * 0.35}s` }}
            >
              <p className="text-xs font-semibold uppercase tracking-[0.24em] text-gray-400 dark:text-gray-500">
                {item.title}
              </p>
              <p className="mt-4 text-4xl font-black tracking-tight text-black dark:text-white">
                {item.value}
              </p>
              <p className="mt-3 text-sm leading-6 text-gray-500 dark:text-gray-400">
                {item.text}
              </p>
            </article>
          ))}
        </div>

        <div className="mb-12 grid gap-6 lg:grid-cols-2">
          <section className="glass-panel rounded-[2rem] border border-white/70 p-6 shadow-[0_30px_80px_-52px_rgba(0,0,0,0.65)] dark:border-white/10">
            <SectionHeader
              title={t.products.bestSellers}
              description={t.products.bestSellersText}
              actionLabel={t.products.browseAll}
            />
            <div className="grid grid-cols-2 gap-4">
              {bestSellerProducts.map((product, index) => (
                <ProductCard
                  key={product.id}
                  product={product}
                  index={index}
                  badgeLabel={t.products.badgeBestSeller}
                  badgeTone="emerald"
                />
              ))}
            </div>
          </section>

          <section className="glass-panel rounded-[2rem] border border-white/70 p-6 shadow-[0_30px_80px_-52px_rgba(0,0,0,0.65)] dark:border-white/10">
            <SectionHeader
              title={t.products.newArrivals}
              description={t.products.newArrivalsText}
              actionLabel={t.products.browseAll}
            />
            <div className="grid grid-cols-2 gap-4">
              {newArrivalProducts.map((product, index) => (
                <ProductCard
                  key={product.id}
                  product={product}
                  index={index}
                  badgeLabel={t.products.badgeNew}
                  badgeTone="blue"
                />
              ))}
            </div>
          </section>
        </div>

        <section>
          <SectionHeader
            title={t.products.allProducts}
            description={t.products.allProductsText}
            actionLabel={`${t.products.page} ${currentPage} ${t.products.of} ${totalPages}`}
          />

          {paginatedProducts.length ? (
            <>
              <div className="grid grid-cols-2 gap-6 md:grid-cols-3 lg:grid-cols-4 md:gap-8">
                {paginatedProducts.map((product, index) => (
                  <ProductCard
                    key={product.id}
                    product={product}
                    index={index}
                    badgeLabel={t.products.badgePopular}
                  />
                ))}
              </div>

              <div className="mt-10 flex flex-wrap items-center justify-center gap-3">
                <button
                  onClick={() => updateParams({ page: Math.max(1, currentPage - 1) })}
                  disabled={currentPage === 1}
                  className="rounded-full border border-gray-200 px-4 py-2 text-sm font-semibold text-gray-600 transition hover:border-black hover:text-black disabled:cursor-not-allowed disabled:opacity-30 dark:border-gray-700 dark:text-gray-300 dark:hover:border-white dark:hover:text-white"
                >
                  Prev
                </button>

                {Array.from({ length: totalPages }, (_, index) => (
                  <button
                    key={index}
                    onClick={() => updateParams({ page: index + 1 })}
                    className={`h-11 min-w-11 rounded-full px-4 text-sm font-semibold transition ${
                      currentPage === index + 1
                        ? "bg-black text-white dark:bg-white dark:text-black"
                        : "border border-gray-200 text-gray-600 dark:border-gray-700 dark:text-gray-300"
                    }`}
                  >
                    {index + 1}
                  </button>
                ))}

                <button
                  onClick={() => updateParams({ page: Math.min(totalPages, currentPage + 1) })}
                  disabled={currentPage === totalPages}
                  className="rounded-full border border-gray-200 px-4 py-2 text-sm font-semibold text-gray-600 transition hover:border-black hover:text-black disabled:cursor-not-allowed disabled:opacity-30 dark:border-gray-700 dark:text-gray-300 dark:hover:border-white dark:hover:text-white"
                >
                  Next
                </button>
              </div>
            </>
          ) : (
            <div className="rounded-3xl border border-dashed border-gray-200 px-6 py-16 text-center dark:border-gray-800">
              <p className="text-lg font-semibold text-black dark:text-white">
                {t.products.noResultsTitle}
              </p>
              <p className="mt-2 text-sm text-gray-500 dark:text-gray-400">
                {t.products.noResultsText}
              </p>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
