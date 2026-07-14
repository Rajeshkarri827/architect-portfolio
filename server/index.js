require("dotenv").config();

if (!process.env.JWT_SECRET) {
  console.error("Missing JWT_SECRET in environment. Copy .env.example to .env and fill it in.");
  process.exit(1);
}

const path = require("path");
const fs = require("fs");
const express = require("express");
const cors = require("cors");

require("./db"); // ensures DB file + tables exist and are seeded

const authRoutes = require("./routes/auth");
const contentRoutes = require("./routes/content");
const uploadRoutes = require("./routes/upload");

const app = express();
const PORT = process.env.PORT || 4000;
const CLIENT_ORIGIN = process.env.CLIENT_ORIGIN || "http://localhost:5173";

app.use(cors({ origin: CLIENT_ORIGIN }));
app.use(express.json({ limit: "1mb" }));

app.use("/uploads", express.static(path.join(__dirname, "uploads")));

app.use("/api/auth", authRoutes);
app.use("/api/content", contentRoutes);
app.use("/api/upload", uploadRoutes);

app.get("/api/health", (req, res) => res.json({ ok: true }));

// Optionally serve a built frontend from the same service (single-deploy setup).
// Run `npm run build` inside /client, which outputs to /client/dist.
const clientDist = path.join(__dirname, "..", "client", "dist");
if (fs.existsSync(clientDist)) {
  app.use(express.static(clientDist));
  app.get("*", (req, res) => {
    if (req.path.startsWith("/api") || req.path.startsWith("/uploads")) return res.status(404).end();
    res.sendFile(path.join(clientDist, "index.html"));
  });
}

app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).json({ error: "Something went wrong on the server." });
});

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});
