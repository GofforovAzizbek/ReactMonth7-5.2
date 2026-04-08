import {
  ArcElement,
  BarElement,
  CategoryScale,
  Chart as ChartJS,
  Filler,
  Legend,
  LineElement,
  LinearScale,
  PointElement,
  Tooltip,
} from "chart.js";
import { Bar, Line, Pie } from "react-chartjs-2";
import { useQuery } from "@tanstack/react-query";
import axiosInstance from "../../Config/axios";
import { AdminPanelSkeleton } from "../Loader";

ChartJS.register(
  CategoryScale,
  LinearScale,
  BarElement,
  ArcElement,
  PointElement,
  LineElement,
  Tooltip,
  Legend,
  Filler,
);

const BRAND = {
  navy: "#0f172a",
  slate: "#475569",
  sky: "#38bdf8",
  blue: "#2563eb",
  emerald: "#10b981",
  green: "#34d399",
  amber: "#f59e0b",
  rose: "#fb7185",
  violet: "#8b5cf6",
  indigo: "#6366f1",
};

const baseChartOptions = {
  responsive: true,
  maintainAspectRatio: false,
  plugins: {
    legend: {
      labels: {
        color: "#475569",
        boxWidth: 12,
        usePointStyle: true,
        pointStyle: "circle",
        padding: 16,
      },
    },
  },
};

const normalizeCollection = (payload) =>
  Array.isArray(payload)
    ? payload
    : Array.isArray(payload?.data)
      ? payload.data
      : [];

const fetchCollection = async (resource) => {
  const res = await axiosInstance.get(`/${resource}`);
  return normalizeCollection(res.data);
};

const currency = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  maximumFractionDigits: 0,
});

function MetricCard({
  label,
  value,
  hint,
  accent = "text-slate-900",
  tone = "from-slate-50 to-white",
}) {
  return (
    <article
      className={`rounded-[1.75rem] border border-slate-200 bg-gradient-to-br ${tone} p-5 shadow-[0_22px_60px_-42px_rgba(15,23,42,0.32)]`}
    >
      <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-slate-500">
        {label}
      </p>
      <p className={`mt-3 text-3xl font-black tracking-tight ${accent}`}>
        {value}
      </p>
      <p className="mt-2 text-xs leading-5 text-slate-500">{hint}</p>
    </article>
  );
}

function ChartCard({ title, subtitle, children, tall = false }) {
  return (
    <section className="overflow-hidden rounded-[1.9rem] border border-slate-200 bg-white shadow-[0_22px_60px_-42px_rgba(15,23,42,0.24)]">
      <div className="border-b border-slate-100 px-5 py-4">
        <h2 className="text-lg font-black tracking-tight text-slate-900">
          {title}
        </h2>
        {subtitle ? (
          <p className="mt-1 text-sm text-slate-500">{subtitle}</p>
        ) : null}
      </div>
      <div className={`${tall ? "h-[360px]" : "h-[320px]"} p-5`}>{children}</div>
    </section>
  );
}

function EmptyChartState({ message }) {
  return (
    <div className="flex h-full items-center justify-center rounded-2xl border border-dashed border-slate-200 bg-slate-50 px-4 text-center text-sm text-slate-400">
      {message}
    </div>
  );
}

function StatPill({ label, value, tone = "bg-slate-100 text-slate-700" }) {
  return (
    <div className={`rounded-2xl px-4 py-3 ${tone}`}>
      <p className="text-[11px] font-semibold uppercase tracking-[0.14em] opacity-80">
        {label}
      </p>
      <p className="mt-2 text-2xl font-black tracking-tight">{value}</p>
    </div>
  );
}

const buildPriceRangeData = (products) => {
  const ranges = [
    { label: "$0-50", count: 0 },
    { label: "$50-100", count: 0 },
    { label: "$100-200", count: 0 },
    { label: "$200+", count: 0 },
  ];

  products.forEach((product) => {
    const price = Number(product.price || 0);

    if (price < 50) ranges[0].count += 1;
    else if (price < 100) ranges[1].count += 1;
    else if (price < 200) ranges[2].count += 1;
    else ranges[3].count += 1;
  });

  return {
    labels: ranges.map((range) => range.label),
    datasets: [
      {
        label: "Products",
        data: ranges.map((range) => range.count),
        backgroundColor: [BRAND.sky, BRAND.blue, BRAND.indigo, BRAND.navy],
        borderRadius: 14,
        borderSkipped: false,
      },
    ],
  };
};

const buildTopProductsData = (products) => {
  const topProducts = [...products]
    .sort((a, b) => Number(b.price || 0) - Number(a.price || 0))
    .slice(0, 6);

  return {
    labels: topProducts.map((product) => product.name || "Unnamed"),
    datasets: [
      {
        label: "Price",
        data: topProducts.map((product) => Number(product.price || 0)),
        backgroundColor: [
          BRAND.navy,
          BRAND.indigo,
          BRAND.blue,
          BRAND.sky,
          BRAND.violet,
          BRAND.rose,
        ],
        borderRadius: 14,
        borderSkipped: false,
      },
    ],
  };
};

const buildOrderStatusData = (orders) => {
  const statuses = ["pending", "processing", "shipped", "delivered", "cancelled"];
  const statusLabels = {
    pending: "Pending",
    processing: "Processing",
    shipped: "Shipped",
    delivered: "Delivered",
    cancelled: "Cancelled",
  };

  const counts = statuses.reduce((acc, key) => ({ ...acc, [key]: 0 }), {});

  orders.forEach((order) => {
    const status = String(order.status || "").toLowerCase();
    if (status in counts) counts[status] += 1;
  });

  return {
    labels: statuses.map((status) => statusLabels[status]),
    datasets: [
      {
        label: "Orders",
        data: statuses.map((status) => counts[status]),
        backgroundColor: [
          BRAND.amber,
          BRAND.indigo,
          BRAND.sky,
          BRAND.emerald,
          BRAND.rose,
        ],
        borderWidth: 0,
      },
    ],
  };
};

const buildRevenueTrendData = (orders) => {
  const monthMap = new Map();

  orders.forEach((order) => {
    const date = new Date(order.date);
    if (Number.isNaN(date.getTime())) return;

    const label = date.toLocaleString("en-US", { month: "short", day: "numeric" });
    monthMap.set(label, (monthMap.get(label) || 0) + Number(order.total || order.amount || 0));
  });

  return {
    labels: [...monthMap.keys()],
    datasets: [
      {
        label: "Revenue",
        data: [...monthMap.values()],
        borderColor: BRAND.blue,
        backgroundColor: "rgba(37, 99, 235, 0.16)",
        fill: true,
        tension: 0.35,
        pointRadius: 4,
        pointHoverRadius: 5,
        pointBackgroundColor: BRAND.blue,
      },
    ],
  };
};

const buildCategoryData = (products) => {
  const counts = products.reduce((acc, product) => {
    const category = product.category || "Other";
    acc[category] = (acc[category] || 0) + 1;
    return acc;
  }, {});

  return {
    labels: Object.keys(counts),
    datasets: [
      {
        label: "Catalog share",
        data: Object.values(counts),
        backgroundColor: [
          BRAND.navy,
          BRAND.blue,
          BRAND.sky,
          BRAND.violet,
          BRAND.emerald,
          BRAND.amber,
        ],
        borderWidth: 0,
      },
    ],
  };
};

const buildStockHealthData = (products) => {
  const buckets = {
    "Low (<25)": 0,
    "Medium (25-50)": 0,
    "Healthy (50+)": 0,
  };

  products.forEach((product) => {
    const stock = Number(product.stock || 0);
    if (stock < 25) buckets["Low (<25)"] += 1;
    else if (stock <= 50) buckets["Medium (25-50)"] += 1;
    else buckets["Healthy (50+)"] += 1;
  });

  return {
    labels: Object.keys(buckets),
    datasets: [
      {
        label: "Products",
        data: Object.values(buckets),
        backgroundColor: [BRAND.rose, BRAND.amber, BRAND.emerald],
        borderRadius: 14,
        borderSkipped: false,
      },
    ],
  };
};

const buildTopSellingProductsData = (products, orders) => {
  const salesMap = {};

  orders.forEach((order) => {
    order.items?.forEach((item) => {
      salesMap[item.productId] = (salesMap[item.productId] || 0) + Number(item.quantity || 0);
    });
  });

  const topSelling = products
    .map((product) => ({
      ...product,
      sold: salesMap[product.id] || 0,
    }))
    .sort((a, b) => b.sold - a.sold || (b.rating || 0) - (a.rating || 0))
    .slice(0, 6);

  return {
    labels: topSelling.map((product) => product.name || "Unnamed"),
    datasets: [
      {
        label: "Units sold",
        data: topSelling.map((product) => product.sold),
        backgroundColor: [
          BRAND.emerald,
          BRAND.green,
          BRAND.sky,
          BRAND.blue,
          BRAND.indigo,
          BRAND.violet,
        ],
        borderRadius: 14,
        borderSkipped: false,
      },
    ],
  };
};

const productsBarOptions = {
  ...baseChartOptions,
  plugins: {
    ...baseChartOptions.plugins,
    legend: { display: false },
  },
  scales: {
    y: {
      beginAtZero: true,
      ticks: { precision: 0, color: "#64748b" },
      grid: { color: "#e2e8f0" },
    },
    x: {
      ticks: { color: "#64748b" },
      grid: { display: false },
    },
  },
};

const horizontalBarOptions = {
  ...productsBarOptions,
  indexAxis: "y",
};

const orderStatusOptions = {
  ...baseChartOptions,
  plugins: {
    ...baseChartOptions.plugins,
    legend: {
      position: "bottom",
      labels: {
        color: "#475569",
        boxWidth: 12,
        padding: 18,
        usePointStyle: true,
      },
    },
  },
};

const lineOptions = {
  ...baseChartOptions,
  plugins: {
    ...baseChartOptions.plugins,
    legend: { display: false },
  },
  scales: {
    y: {
      beginAtZero: true,
      ticks: {
        color: "#64748b",
        callback: (value) => `$${value}`,
      },
      grid: { color: "#e2e8f0" },
    },
    x: {
      ticks: { color: "#64748b" },
      grid: { display: false },
    },
  },
};

function DashboardContent({ products, orders }) {
  const priceRangeData = buildPriceRangeData(products);
  const topProductsData = buildTopProductsData(products);
  const orderStatusData = buildOrderStatusData(orders);
  const revenueTrendData = buildRevenueTrendData(orders);
  const categoryData = buildCategoryData(products);
  const stockHealthData = buildStockHealthData(products);
  const topSellingProductsData = buildTopSellingProductsData(products, orders);

  const deliveredCount =
    orderStatusData.datasets[0].data[orderStatusData.labels.indexOf("Delivered")] || 0;
  const cancelledCount =
    orderStatusData.datasets[0].data[orderStatusData.labels.indexOf("Cancelled")] || 0;
  const pendingCount =
    orderStatusData.datasets[0].data[orderStatusData.labels.indexOf("Pending")] || 0;
  const shippedCount =
    orderStatusData.datasets[0].data[orderStatusData.labels.indexOf("Shipped")] || 0;

  const totalRevenue = orders.reduce(
    (sum, order) => sum + Number(order.total || order.amount || 0),
    0,
  );
  const avgOrderValue = orders.length ? totalRevenue / orders.length : 0;
  const totalStock = products.reduce((sum, product) => sum + Number(product.stock || 0), 0);
  const avgRating = products.length
    ? products.reduce((sum, product) => sum + Number(product.rating || 0), 0) /
      products.length
    : 0;

  const categoryEntries = categoryData.labels.map((label, index) => ({
    label,
    value: categoryData.datasets[0].data[index],
  }));
  const topCategory = [...categoryEntries].sort((a, b) => b.value - a.value)[0];

  return (
    <div className="space-y-5">
      <section className="overflow-hidden rounded-[2rem] border border-slate-200 bg-gradient-to-br from-slate-950 via-slate-900 to-blue-900 px-6 py-6 text-white shadow-[0_28px_80px_-44px_rgba(15,23,42,0.75)]">
        <div className="grid gap-6 lg:grid-cols-[1.1fr_0.9fr]">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.22em] text-sky-200/90">
              Site performance overview
            </p>
            <h2 className="mt-3 text-3xl font-black tracking-tight">
              Richer admin analytics for products, sales, and stock
            </h2>
            <p className="mt-3 max-w-2xl text-sm leading-6 text-slate-300">
              This dashboard now shows deeper store health: revenue movement,
              product distribution, order pipeline, stock balance, and which
              items are actually leading the catalog.
            </p>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <StatPill
              label="Revenue"
              value={currency.format(totalRevenue)}
              tone="bg-white/10 text-white"
            />
            <StatPill
              label="Avg order"
              value={currency.format(avgOrderValue)}
              tone="bg-sky-400/15 text-sky-50"
            />
            <StatPill
              label="Inventory units"
              value={totalStock}
              tone="bg-emerald-400/15 text-emerald-50"
            />
            <StatPill
              label="Avg rating"
              value={avgRating.toFixed(1)}
              tone="bg-violet-400/15 text-violet-50"
            />
          </div>
        </div>
      </section>

      <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <MetricCard
          label="Total Products"
          value={products.length}
          hint="Current catalog size"
          tone="from-white to-sky-50"
        />
        <MetricCard
          label="Delivered Orders"
          value={deliveredCount}
          hint="Completed purchases"
          accent="text-emerald-600"
          tone="from-white to-emerald-50"
        />
        <MetricCard
          label="Orders In Flow"
          value={pendingCount + shippedCount}
          hint="Pending plus shipped orders"
          accent="text-amber-600"
          tone="from-white to-amber-50"
        />
        <MetricCard
          label="Top Category"
          value={topCategory?.label || "N/A"}
          hint={`${topCategory?.value || 0} products leading the catalog`}
          accent="text-indigo-700"
          tone="from-white to-indigo-50"
        />
      </section>

      <section className="grid gap-5 xl:grid-cols-[1.2fr_0.8fr]">
        <ChartCard
          title="Revenue Trend"
          subtitle="Order revenue progression across available dates"
          tall
        >
          {revenueTrendData.labels.length ? (
            <Line data={revenueTrendData} options={lineOptions} />
          ) : (
            <EmptyChartState message="No order revenue data available yet." />
          )}
        </ChartCard>

        <ChartCard
          title="Order Status Pipeline"
          subtitle="Pending, processing, shipped, delivered, and cancelled"
          tall
        >
          {orderStatusData.labels.length ? (
            <Pie data={orderStatusData} options={orderStatusOptions} />
          ) : (
            <EmptyChartState message="No order status data available yet." />
          )}
        </ChartCard>
      </section>

      <section className="grid gap-5 xl:grid-cols-2">
        <ChartCard
          title="Products Price Distribution"
          subtitle="Grouped by price range"
        >
          {priceRangeData.labels.length ? (
            <Bar data={priceRangeData} options={productsBarOptions} />
          ) : (
            <EmptyChartState message="No products available for price distribution." />
          )}
        </ChartCard>

        <ChartCard
          title="Top 6 Most Expensive Products"
          subtitle="Product names compared by price"
        >
          {topProductsData.labels.length ? (
            <Bar data={topProductsData} options={horizontalBarOptions} />
          ) : (
            <EmptyChartState message="No products available for price comparison." />
          )}
        </ChartCard>
      </section>

      <section className="grid gap-5 xl:grid-cols-2">
        <ChartCard
          title="Top Selling Products"
          subtitle="Based on quantities sold from current orders"
        >
          {topSellingProductsData.labels.length ? (
            <Bar data={topSellingProductsData} options={horizontalBarOptions} />
          ) : (
            <EmptyChartState message="No sales data available for top-selling products." />
          )}
        </ChartCard>

        <ChartCard
          title="Stock Health"
          subtitle="How balanced current inventory levels look"
        >
          {stockHealthData.labels.length ? (
            <Bar data={stockHealthData} options={productsBarOptions} />
          ) : (
            <EmptyChartState message="No stock data available." />
          )}
        </ChartCard>
      </section>

      <section className="grid gap-5 xl:grid-cols-[0.9fr_1.1fr]">
        <ChartCard
          title="Catalog Category Split"
          subtitle="Share of products by category"
        >
          {categoryData.labels.length ? (
            <Pie data={categoryData} options={orderStatusOptions} />
          ) : (
            <EmptyChartState message="No category data available." />
          )}
        </ChartCard>

        <div className="overflow-hidden rounded-[1.9rem] border border-slate-200 bg-white shadow-[0_22px_60px_-42px_rgba(15,23,42,0.24)]">
          <div className="border-b border-slate-100 px-5 py-4">
            <h2 className="text-lg font-black tracking-tight text-slate-900">
              Quick Business Snapshot
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              A fast breakdown of pricing, orders, and catalog pressure points
            </p>
          </div>
          <div className="grid gap-3 p-5 sm:grid-cols-2">
            {[
              {
                label: "Cancelled orders",
                value: cancelledCount,
                tone: "border-rose-100 bg-rose-50 text-rose-700",
              },
              {
                label: "Delivered orders",
                value: deliveredCount,
                tone: "border-emerald-100 bg-emerald-50 text-emerald-700",
              },
              {
                label: "Highest price",
                value: currency.format(
                  Math.max(...products.map((product) => Number(product.price || 0)), 0),
                ),
                tone: "border-indigo-100 bg-indigo-50 text-indigo-700",
              },
              {
                label: "Average stock",
                value: products.length
                  ? Math.round(totalStock / products.length)
                  : 0,
                tone: "border-amber-100 bg-amber-50 text-amber-700",
              },
              {
                label: "Low-stock products",
                value: products.filter((product) => Number(product.stock || 0) < 25).length,
                tone: "border-slate-200 bg-slate-50 text-slate-700",
              },
              {
                label: "Active orders",
                value: orders.filter((order) =>
                  ["pending", "processing", "shipped"].includes(
                    String(order.status || "").toLowerCase(),
                  ),
                ).length,
                tone: "border-sky-100 bg-sky-50 text-sky-700",
              },
            ].map((item) => (
              <div
                key={item.label}
                className={`rounded-2xl border p-4 ${item.tone}`}
              >
                <p className="text-[11px] font-semibold uppercase tracking-[0.14em]">
                  {item.label}
                </p>
                <p className="mt-2 text-2xl font-black tracking-tight">
                  {item.value}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}

export function DashboardPage() {
  const {
    data: products = [],
    isLoading: loadingProducts,
    isError: productsError,
  } = useQuery({
    queryKey: ["dashboard", "products"],
    queryFn: () => fetchCollection("products"),
  });

  const {
    data: orders = [],
    isLoading: loadingOrders,
    isError: ordersError,
  } = useQuery({
    queryKey: ["dashboard", "orders"],
    queryFn: () => fetchCollection("orders"),
  });

  if (loadingProducts || loadingOrders) {
    return <AdminPanelSkeleton />;
  }

  if (productsError || ordersError) {
    return (
      <section className="rounded-2xl border border-rose-200 bg-rose-50 px-5 py-4 text-sm text-rose-700 shadow-sm">
        Unable to load dashboard statistics. Please check the backend and try
        again.
      </section>
    );
  }

  return <DashboardContent products={products} orders={orders} />;
}
