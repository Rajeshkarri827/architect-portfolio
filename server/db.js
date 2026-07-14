const path = require("path");
const bcrypt = require("bcryptjs");
const Database = require("better-sqlite3");

const DB_PATH = path.join(__dirname, "data.db");
const db = new Database(DB_PATH);
db.pragma("journal_mode = WAL");

db.exec(`
  CREATE TABLE IF NOT EXISTS site_content (
    id INTEGER PRIMARY KEY CHECK (id = 1),
    data TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS admin (
    id INTEGER PRIMARY KEY CHECK (id = 1),
    password_hash TEXT NOT NULL
  );
`);

const DEFAULT_CONTENT = {
  brand: {
    name: "Meera Rao",
    role: "Architect",
    studio: "Studio Rao",
    tagline: "Buildings that hold their ground.",
    location: "Bengaluru, India",
    email: "hello@studiorao.in",
    phone: "+91 90000 00000",
    whatsappNumber: "919000000000",
    whatsappMessage: "Hi Meera — I found your site and would like to talk about a project.",
    instagram: "https://instagram.com",
    linkedin: "https://linkedin.com",
    heroImage:
      "https://images.unsplash.com/photo-1487958449943-2429e8be8625?q=80&w=1600&auto=format&fit=crop",
  },
  about: {
    text:
      "I design buildings that respond to climate, material, and the way people actually move through a day. Ten years into practice, across residential, institutional, and adaptive-reuse work, the constant has been the same: get the section right, and the rest follows.\n\nBased in Bengaluru, working across South India.",
    portrait:
      "https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?q=80&w=1200&auto=format&fit=crop",
    stats: [
      { id: "s1", label: "Years in practice", value: "10" },
      { id: "s2", label: "Projects built", value: "24" },
      { id: "s3", label: "Sq. ft delivered", value: "310K" },
    ],
  },
  services: [
    { id: "sv1", title: "Residential", copy: "Houses and additions designed around light, material, and how a family actually lives." },
    { id: "sv2", title: "Interiors", copy: "Full interior fit-outs, from spatial planning through to furniture and fixture detailing." },
    { id: "sv3", title: "Adaptive reuse", copy: "Reworking existing structures — old bungalows, warehouses, mills — for new use." },
    { id: "sv4", title: "Consulting", copy: "Design review, feasibility studies, and site evaluation for early-stage projects." },
  ],
  projects: [
    {
      id: "p1",
      sheet: "A-101",
      title: "Court House",
      category: "Residential",
      year: "2025",
      location: "Whitefield, Bengaluru",
      description:
        "A single-family house organised around a central courtyard that pulls light and cross-ventilation into every room. Exposed brick and board-formed concrete left untreated.",
      cover: "https://images.unsplash.com/photo-1600585154340-be6161a56a0c?q=80&w=1600&auto=format&fit=crop",
      gallery: ["https://images.unsplash.com/photo-1600585154340-be6161a56a0c?q=80&w=1600&auto=format&fit=crop"],
      video: "",
    },
    {
      id: "p2",
      sheet: "A-102",
      title: "Millworks Studio",
      category: "Adaptive Reuse",
      year: "2024",
      location: "Rajajinagar, Bengaluru",
      description:
        "Conversion of a disused textile mill into a shared studio space for eight design practices. Original steel trusses retained and re-exposed.",
      cover: "https://images.unsplash.com/photo-1493397212122-2b85dda8106b?q=80&w=1600&auto=format&fit=crop",
      gallery: [],
      video: "",
    },
    {
      id: "p3",
      sheet: "A-103",
      title: "Ridge Library",
      category: "Institutional",
      year: "2023",
      location: "Nandi Hills Road",
      description:
        "A small community library stepping down a sloped site in three linked volumes, each lit by a single roof monitor.",
      cover: "https://images.unsplash.com/photo-1524230507669-5ff97982bb5e?q=80&w=1600&auto=format&fit=crop",
      gallery: [],
      video: "",
    },
    {
      id: "p4",
      sheet: "A-104",
      title: "Linen House Interiors",
      category: "Interiors",
      year: "2023",
      location: "Indiranagar, Bengaluru",
      description:
        "Full interior fit-out for a 3,200 sq. ft apartment — a restrained material palette of lime plaster, oak, and unlacquered brass.",
      cover: "https://images.unsplash.com/photo-1600210492486-724fe5c67fb0?q=80&w=1600&auto=format&fit=crop",
      gallery: [],
      video: "",
    },
  ],
};

// Seed content row once.
const contentRow = db.prepare("SELECT id FROM site_content WHERE id = 1").get();
if (!contentRow) {
  db.prepare("INSERT INTO site_content (id, data) VALUES (1, ?)").run(JSON.stringify(DEFAULT_CONTENT));
}

// Seed admin password once, from env var ADMIN_PASSWORD.
const adminRow = db.prepare("SELECT id FROM admin WHERE id = 1").get();
if (!adminRow) {
  const initialPassword = process.env.ADMIN_PASSWORD || "changeme";
  const hash = bcrypt.hashSync(initialPassword, 10);
  db.prepare("INSERT INTO admin (id, password_hash) VALUES (1, ?)").run(hash);
  console.log(
    initialPassword === "changeme"
      ? "⚠️  No ADMIN_PASSWORD set in .env — defaulted to 'changeme'. Set ADMIN_PASSWORD and delete data.db to reseed, or change it from the admin panel after logging in."
      : "Admin password seeded from ADMIN_PASSWORD env var."
  );
}

module.exports = db;
