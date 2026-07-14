const express = require("express");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const db = require("../db");
const { requireAuth } = require("../middleware/auth");

const router = express.Router();

// Basic brute-force slowdown: track failed attempts per IP in memory.
const failedAttempts = new Map();
const MAX_ATTEMPTS = 8;
const WINDOW_MS = 10 * 60 * 1000;

router.post("/login", (req, res) => {
  const { password } = req.body || {};
  const ip = req.ip;

  const record = failedAttempts.get(ip);
  if (record && record.count >= MAX_ATTEMPTS && Date.now() - record.first < WINDOW_MS) {
    return res.status(429).json({ error: "Too many attempts. Try again later." });
  }

  if (!password || typeof password !== "string") {
    return res.status(400).json({ error: "Password is required." });
  }

  const row = db.prepare("SELECT password_hash FROM admin WHERE id = 1").get();
  const ok = row && bcrypt.compareSync(password, row.password_hash);

  if (!ok) {
    const next = record && Date.now() - record.first < WINDOW_MS
      ? { count: record.count + 1, first: record.first }
      : { count: 1, first: Date.now() };
    failedAttempts.set(ip, next);
    return res.status(401).json({ error: "Incorrect password." });
  }

  failedAttempts.delete(ip);
  const token = jwt.sign({ role: "admin" }, process.env.JWT_SECRET, { expiresIn: "12h" });
  res.json({ token });
});

router.post("/change-password", requireAuth, (req, res) => {
  const { currentPassword, newPassword } = req.body || {};
  if (!newPassword || typeof newPassword !== "string" || newPassword.length < 8) {
    return res.status(400).json({ error: "New password must be at least 8 characters." });
  }

  const row = db.prepare("SELECT password_hash FROM admin WHERE id = 1").get();
  const ok = row && bcrypt.compareSync(currentPassword || "", row.password_hash);
  if (!ok) {
    return res.status(401).json({ error: "Current password is incorrect." });
  }

  const hash = bcrypt.hashSync(newPassword, 10);
  db.prepare("UPDATE admin SET password_hash = ? WHERE id = 1").run(hash);
  res.json({ ok: true });
});

module.exports = router;
