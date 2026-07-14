const express = require("express");
const db = require("../db");
const { requireAuth } = require("../middleware/auth");

const router = express.Router();

router.get("/", (req, res) => {
  const row = db.prepare("SELECT data FROM site_content WHERE id = 1").get();
  if (!row) return res.status(404).json({ error: "No content found." });
  res.json(JSON.parse(row.data));
});

router.put("/", requireAuth, (req, res) => {
  const content = req.body;
  if (!content || typeof content !== "object") {
    return res.status(400).json({ error: "Request body must be a JSON object." });
  }
  db.prepare("UPDATE site_content SET data = ? WHERE id = 1").run(JSON.stringify(content));
  res.json({ ok: true });
});

module.exports = router;
