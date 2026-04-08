"use strict";
const express = require("express");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const cors = require("cors");
const multer = require("multer");
const { products, admins, orders } = require("./db.json");
const { authenticateToken } = require("./auth");
const fs = require("fs");

const app = express();
app.use(express.json());

// static files
app.use(express.static("public"));

app.use(
  cors({
    origin: "*",
  }),
);
// Configure multer for file storage
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, "public/images");
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + "-" + Math.round(Math.random() * 1e9);
    const fileExtension = file.originalname.split(".").pop();
    cb(null, `${file.fieldname}-${uniqueSuffix}.${fileExtension}`);
  },
});
const upload = multer({ storage });

// Authentication
app.post("/auth/login", (req, res) => {
  const { username, password } = req.body;
  const user = admins.find((u) => u.username === username);

  if (!user) return res.status(400).json({ message: "User not found" });

  bcrypt.compare(password, user.password, (err, isMatch) => {
    if (!isMatch)
      return res.status(400).json({ message: "Invalid credentials" });
    const token = jwt.sign({ userId: user.id, role: user.role }, "secret_key", {
      expiresIn: "1h",
    });
    res.json({ message: "Success", data: { token } });
  });
});

// Admins Endpoint
app.get("/admins", (req, res) => {
  const filters = req.query;
  const result = Object.keys(filters).length
    ? admins.filter((admin) =>
        Object.entries(filters).every(
          ([key, value]) => String(admin[key]) === String(value),
        ),
      )
    : admins;
  res.json(result);
});

// Products Endpoints
app.get("/products", (req, res) => {
  res.json({ message: "Success", data: products });
});

app.get("/products/:id", (req, res) => {
  const product = products.find((p) => p.id === parseInt(req.params.id));
  if (!product) return res.status(404).json({ message: "Product not found" });
  res.json({ message: "Success", data: product });
});

app.post("/products", upload.single("image"), (req, res) => {
  let { name, category, price, description, stock, rating } = req.body;
  const image = req.file ? `/images/${req.file.filename}` : null; // Save image path if file was uploaded

  console.log(`req.body`, req.body);
  price = parseFloat(price);
  stock = parseFloat(stock);
  rating = parseFloat(rating);

  // Validation
  if (typeof name !== "string" || name.trim() === "") {
    return res.status(400).json({ message: "Invalid or missing 'name' field" });
  }
  if (typeof category !== "string" || category.trim() === "") {
    return res
      .status(400)
      .json({ message: "Invalid or missing 'category' field" });
  }
  if (typeof price !== "number" || price <= 0) {
    return res
      .status(400)
      .json({ message: "Invalid 'price' field, must be a positive number" });
  }
  if (typeof description !== "string" || description.trim() === "") {
    return res
      .status(400)
      .json({ message: "Invalid or missing 'description' field" });
  }
  if (!image) {
    return res.status(400).json({ message: "Image file is required" });
  }
  if (typeof stock !== "number" || stock < 0) {
    return res.status(400).json({
      message: "Invalid 'stock' field, must be a non-negative number",
    });
  }
  if (typeof rating !== "number" || rating < 0 || rating > 5) {
    return res
      .status(400)
      .json({ message: "Invalid 'rating' field, must be between 0 and 5" });
  }
  if (products.find((p) => p.name === name)) {
    return res.status(400).json({ message: "Product already exists" });
  }

  // Create new product
  const newProduct = {
    id: products.length + 1, // Automatically assign an ID based on array length
    name,
    category,
    price,
    description,
    image,
    stock,
    rating,
  };

  products.push(newProduct);

  fs.writeFileSync(
    "./db.json",
    JSON.stringify({ products, orders, admins }, null, 2),
  );

  res
    .status(201)
    .json({ message: "Product added successfully", data: newProduct });
});

// Update an existing product
app.patch("/products/:id", upload.single("image"), (req, res) => {
  const productId = parseInt(req.params.id);
  let product = products.find((p) => p.id === productId);
  if (!product) return res.status(404).json({ message: "Product not found" });

  // Extract fields
  const { name, category, price, description, stock, rating } = req.body;
  const image = req.file ? `/images/${req.file.filename}` : product.image;

  // Update product fields
  product = {
    ...product,
    name: name || product.name,
    category: category || product.category,
    price: price ? parseFloat(price) : product.price,
    description: description || product.description,
    image,
    stock: stock ? parseInt(stock) : product.stock,
    rating: rating ? parseFloat(rating) : product.rating,
  };

  // Replace product in array and save
  const productIndex = products.findIndex((p) => p.id === productId);
  products[productIndex] = product;

  fs.writeFileSync(
    "./db.json",
    JSON.stringify({ products, orders, admins }, null, 2),
  );

  res.json({ message: "Product updated successfully", data: product });
});

// Delete a product
app.delete("/products/:id", (req, res) => {
  const productId = parseInt(req.params.id);
  const productIndex = products.findIndex((p) => p.id === productId);
  if (productIndex === -1)
    return res.status(404).json({ message: "Product not found" });

  // Remove product from array and save
  products.splice(productIndex, 1);
  fs.writeFileSync(
    "./db.json",
    JSON.stringify({ products, orders, admins }, null, 2),
  );

  res.json({ message: "Product deleted successfully" });
});

// Orders Endpoints
app.get("/orders", (req, res) => {
  res.json({ message: "Success", data: orders });
});

app.post("/orders", (req, res) => {
  const {
    items,
    address,
    customer,
    email,
    phone,
    product,
    amount,
    date,
    status,
    deliveryDate,
  } = req.body;

  // Validation for 'items'
  if (!Array.isArray(items) || items.length === 0) {
    return res.status(400).json({
      message: "Invalid 'items' field, it should be a non-empty array.",
    });
  }

  for (const item of items) {
    if (
      typeof item.productId !== "number" ||
      !products.find((p) => p.id === item.productId)
    ) {
      return res.status(400).json({
        message: `Invalid 'productId' in items: ${item.productId} does not exist.`,
      });
    }
    if (typeof item.quantity !== "number" || item.quantity <= 0) {
      return res
        .status(400)
        .json({ message: "Each item 'quantity' should be a positive number." });
    }
  }

  if (typeof address !== "string" || address.trim() === "") {
    return res.status(400).json({
      message: "Invalid 'address' field, it should be a non-empty string.",
    });
  }

  if (typeof email !== "string" || !/\S+@\S+\.\S+/.test(email)) {
    return res.status(400).json({
      message: "Invalid 'email' field, it should be a valid email address.",
    });
  }

  if (deliveryDate && isNaN(Date.parse(deliveryDate))) {
    return res.status(400).json({
      message:
        "Invalid 'deliveryDate' field, it should be a valid date string.",
    });
  }

  const normalizedStatus = String(status || "pending").toLowerCase();
  const validStatuses = ["pending", "delivered", "cancelled"];
  const orderStatus = validStatuses.includes(normalizedStatus)
    ? normalizedStatus
    : "pending";

  const computedTotal = items.reduce((acc, item) => {
    const product = products.find((p) => p.id === item.productId);
    return acc + product.price * item.quantity;
  }, 0);

  const newOrder = {
    id: orders.length + 1,
    customer: typeof customer === "string" ? customer : "",
    email: typeof email === "string" ? email : "",
    phone: typeof phone === "string" ? phone : "",
    address,
    product: typeof product === "string" ? product : "",
    amount:
      typeof amount === "number" ? amount : Number(computedTotal.toFixed(2)),
    date:
      typeof date === "string" && date.trim()
        ? date
        : new Date().toISOString().slice(0, 10),
    status: orderStatus,
    items,
    deliveryDate: deliveryDate || null,
    total: Number(computedTotal.toFixed(2)),
  };

  orders.push(newOrder);

  fs.writeFileSync(
    "./db.json",
    JSON.stringify({ products, orders, admins }, null, 2),
  );

  res.json({ message: "Order placed successfully", data: newOrder });
});

// Update order status
app.patch("/orders/:id", (req, res) => {
  const orderId = parseInt(req.params.id, 10);
  const order = orders.find((o) => o.id === orderId);

  if (!order) {
    return res.status(404).json({ message: "Order not found" });
  }

  const { status } = req.body;
  const normalizedStatus = String(status || "").toLowerCase();
  const validStatuses = ["pending", "delivered", "cancelled"];

  if (!validStatuses.includes(normalizedStatus)) {
    return res.status(400).json({
      message:
        "Invalid status value. Expected pending, delivered, or cancelled.",
    });
  }

  order.status = normalizedStatus;
  fs.writeFileSync(
    "./db.json",
    JSON.stringify({ products, orders, admins }, null, 2),
  );

  res.json({ message: "Order updated successfully", data: order });
});

// Error-handling middleware
app.use((err, req, res, next) => {
  console.error(err.stack); // Log error stack trace for debugging
  res
    .status(500)
    .json({ message: "Internal Server Error", error: err.message });
});

// Start Server
const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`Server is running on http://localhost:${PORT}`);
});

const PALETTE = [
  "#FF6384",
  "#36A2EB",
  "#FFCE56",
  "#4BC0C0",
  "#9966FF",
  "#FF9F40",
];

function withPalette(chartData) {
  if (!chartData || !chartData.datasets) {
    return chartData;
  }

  const datasets = chartData.datasets.map((dataset, index) => ({
    ...dataset,
    backgroundColor: PALETTE,
    borderColor: PALETTE,
    borderWidth: 1,
  }));

  return { ...chartData, datasets };
}

function getAnalytics() {
  const mostSoldProducts = orders.reduce((acc, order) => {
    order.items.forEach((item) => {
      const product = products.find((p) => p.id === item.productId);
      if (product) {
        if (!acc[product.name]) {
          acc[product.name] = 0;
        }
        acc[product.name] += item.quantity;
      }
    });
    return acc;
  }, {});

  const productsByCategory = products.reduce((acc, product) => {
    if (!acc[product.category]) {
      acc[product.category] = 0;
    }
    acc[product.category] += 1;
    return acc;
  }, {});

  const averagePrices = products.reduce(
    (acc, product) => {
      acc.total += product.price;
      acc.count += 1;
      return acc;
    },
    { total: 0, count: 0 },
  );

  const productsAddedPerMonth = products.reduce((acc, product) => {
    // Assuming product IDs are sequential and can give a rough estimate of addition time.
    // This is a simplified assumption. In a real-world scenario, a createdAt timestamp would be used.
    const month = new Date(
      new Date().getFullYear(),
      (product.id - 1) % 12,
      1,
    ).toLocaleString("default", { month: "long" });
    if (!acc[month]) {
      acc[month] = 0;
    }
    acc[month] += 1;
    return acc;
  }, {});

  return {
    mostSoldProducts: {
      labels: Object.keys(mostSoldProducts),
      datasets: [
        {
          label: "Quantity Sold",
          data: Object.values(mostSoldProducts),
        },
      ],
    },
    productsByCategory: {
      labels: Object.keys(productsByCategory),
      datasets: [
        {
          label: "Number of Products",
          data: Object.values(productsByCategory),
        },
      ],
    },
    averagePrices: {
      labels: ["Average Price"],
      datasets: [
        {
          label: "Price in USD",
          data: [
            averagePrices.count > 0
              ? averagePrices.total / averagePrices.count
              : 0,
          ],
        },
      ],
    },
    productsAddedPerMonth: {
      labels: Object.keys(productsAddedPerMonth),
      datasets: [
        {
          label: "Products Added",
          data: Object.values(productsAddedPerMonth),
        },
      ],
    },
  };
}

app.get("/admin/analytics", authenticateToken, (req, res) => {
  const analytics = getAnalytics();
  res.json({
    message: "Success",
    data: {
      mostSoldProducts: analytics.mostSoldProducts || {
        labels: [],
        datasets: [],
      },
      productsByCategory: withPalette(analytics.productsByCategory) || {
        labels: [],
        datasets: [],
      },
      averagePrices: analytics.averagePrices || {
        labels: [],
        datasets: [],
      },
      productsAddedPerMonth: analytics.productsAddedPerMonth || {
        labels: [],
        datasets: [],
      },
    },
  });
});
