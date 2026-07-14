import React, { useState, useEffect, useRef, useCallback } from "react";
import {
  MessageCircle, Mail, Phone, MapPin, Instagram, Linkedin,
  X, Settings, Lock, Plus, Trash2, ChevronLeft, ChevronRight,
  Loader2, Image as ImageIcon, LogOut, Pencil, KeyRound
} from "lucide-react";
import { getContent, saveContent, login, changePassword, uploadImage } from "./api";

/* ============================================================
   DESIGN SYSTEM
   Palette:  ink #16181A · paper #F1EEE7 · concrete #A9A398
             blueprint #2B4C7E · signal #C24914
   Motif: architectural drawing sheet — sheet numbers, crop
          marks, coordinate labels, hairline rules.
   ============================================================ */

const TOKEN_KEY = "architect-site-admin-token";

function uid(prefix = "id") {
  return `${prefix}-${Date.now()}-${Math.floor(Math.random() * 10000)}`;
}

function structuredCloneSafe(obj) {
  return typeof structuredClone === "function" ? structuredClone(obj) : JSON.parse(JSON.stringify(obj));
}

function setDeep(obj, path, value) {
  let cur = obj;
  for (let i = 0; i < path.length - 1; i++) cur = cur[path[i]];
  cur[path[path.length - 1]] = value;
}

/* ---------- small editable primitives ---------- */

function EField({ editing, value, onChange, as = "input", className = "", placeholder = "" }) {
  if (!editing) return null;
  const common = {
    value,
    onChange: (e) => onChange(e.target.value),
    placeholder,
    className:
      "bg-white/90 border border-[#2B4C7E]/40 focus:border-[#2B4C7E] outline-none px-2 py-1 rounded-sm text-[#16181A] w-full " +
      className,
  };
  return as === "textarea" ? <textarea rows={4} {...common} /> : <input type="text" {...common} />;
}

function CoordLabel({ children }) {
  return <span className="mono text-[10px] tracking-[0.2em] uppercase text-[#2B4C7E]">{children}</span>;
}

function EditImageBar({ onFile, url, onUrl, uploading }) {
  const inputRef = useRef(null);
  return (
    <div className="absolute inset-x-0 bottom-0 bg-[#16181A]/90 p-2 flex gap-2">
      <input
        value={url}
        onChange={(e) => onUrl(e.target.value)}
        placeholder="Image URL"
        className="flex-1 bg-white/90 text-[#16181A] text-xs px-2 py-1.5 outline-none"
      />
      <input
        type="file"
        accept="image/*"
        ref={inputRef}
        className="hidden"
        onChange={(e) => e.target.files?.[0] && onFile(e.target.files[0])}
      />
      <button
        onClick={() => inputRef.current?.click()}
        disabled={uploading}
        className="bg-[#2B4C7E] text-white text-xs px-3 py-1.5 flex items-center gap-1 shrink-0 disabled:opacity-60"
      >
        {uploading ? <Loader2 size={12} className="animate-spin" /> : <ImageIcon size={12} />}
        {uploading ? "Uploading" : "Upload"}
      </button>
    </div>
  );
}

/* ---------- Admin login ---------- */

function LoginModal({ onClose, onSuccess }) {
  const [pw, setPw] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async () => {
    if (!pw) return;
    setBusy(true);
    setErr("");
    try {
      const { token } = await login(pw);
      localStorage.setItem(TOKEN_KEY, token);
      onSuccess(token);
    } catch (e) {
      setErr(e.message || "Login failed.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[100] bg-black/60 flex items-center justify-center p-6" onClick={onClose}>
      <div className="bg-[#F1EEE7] w-full max-w-sm p-6 border border-[#16181A]" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <Lock size={16} className="text-[#2B4C7E]" />
            <CoordLabel>Site Admin</CoordLabel>
          </div>
          <button onClick={onClose} aria-label="Close"><X size={18} /></button>
        </div>
        <p className="mono text-xs text-[#16181A]/70 mb-3">Enter the site password to edit content.</p>
        <input
          type="password"
          autoFocus
          value={pw}
          onChange={(e) => { setPw(e.target.value); setErr(""); }}
          onKeyDown={(e) => e.key === "Enter" && submit()}
          className="w-full border border-[#16181A]/40 px-3 py-2 mono text-sm outline-none focus:border-[#2B4C7E] bg-white"
          placeholder="Password"
        />
        {err && <p className="text-[#C24914] mono text-xs mt-2">{err}</p>}
        <button
          onClick={submit}
          disabled={busy}
          className="mt-4 w-full bg-[#16181A] text-[#F1EEE7] mono text-xs tracking-wider uppercase py-2.5 hover:bg-[#2B4C7E] transition-colors disabled:opacity-60 flex items-center justify-center gap-2"
        >
          {busy && <Loader2 size={13} className="animate-spin" />}
          Unlock editing
        </button>
      </div>
    </div>
  );
}

/* ---------- Change password modal ---------- */

function ChangePasswordModal({ token, onClose }) {
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async () => {
    setBusy(true);
    setMsg("");
    try {
      await changePassword(token, current, next);
      setMsg("Password updated.");
      setCurrent("");
      setNext("");
    } catch (e) {
      setMsg(e.message || "Could not update password.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[100] bg-black/60 flex items-center justify-center p-6" onClick={onClose}>
      <div className="bg-[#F1EEE7] w-full max-w-sm p-6 border border-[#16181A]" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <KeyRound size={16} className="text-[#2B4C7E]" />
            <CoordLabel>Change password</CoordLabel>
          </div>
          <button onClick={onClose} aria-label="Close"><X size={18} /></button>
        </div>
        <div className="space-y-3">
          <input
            type="password"
            value={current}
            onChange={(e) => setCurrent(e.target.value)}
            placeholder="Current password"
            className="w-full border border-[#16181A]/40 px-3 py-2 mono text-sm outline-none focus:border-[#2B4C7E] bg-white"
          />
          <input
            type="password"
            value={next}
            onChange={(e) => setNext(e.target.value)}
            placeholder="New password (min 8 characters)"
            className="w-full border border-[#16181A]/40 px-3 py-2 mono text-sm outline-none focus:border-[#2B4C7E] bg-white"
          />
        </div>
        {msg && <p className="mono text-xs mt-2 text-[#2B4C7E]">{msg}</p>}
        <button
          onClick={submit}
          disabled={busy || !current || next.length < 8}
          className="mt-4 w-full bg-[#16181A] text-[#F1EEE7] mono text-xs tracking-wider uppercase py-2.5 hover:bg-[#2B4C7E] transition-colors disabled:opacity-50 flex items-center justify-center gap-2"
        >
          {busy && <Loader2 size={13} className="animate-spin" />}
          Update password
        </button>
      </div>
    </div>
  );
}

/* ---------- Project detail modal ---------- */

function ProjectModal({ project, onClose }) {
  const [idx, setIdx] = useState(0);
  const images = project.gallery && project.gallery.length ? project.gallery : [project.cover];

  return (
    <div className="fixed inset-0 z-[90] bg-[#16181A]/95 overflow-y-auto">
      <div className="max-w-5xl mx-auto px-6 py-10">
        <div className="flex items-center justify-between mb-8">
          <CoordLabel>SHEET {project.sheet} — {project.category}</CoordLabel>
          <button onClick={onClose} className="text-[#F1EEE7] hover:text-[#C24914]" aria-label="Close">
            <X size={22} />
          </button>
        </div>

        <div className="relative bg-black/30 mb-6">
          <img src={images[idx]} alt={project.title} className="w-full max-h-[60vh] object-cover" />
          {images.length > 1 && (
            <>
              <button onClick={() => setIdx((idx - 1 + images.length) % images.length)} className="absolute left-2 top-1/2 -translate-y-1/2 bg-[#F1EEE7] p-1.5">
                <ChevronLeft size={18} />
              </button>
              <button onClick={() => setIdx((idx + 1) % images.length)} className="absolute right-2 top-1/2 -translate-y-1/2 bg-[#F1EEE7] p-1.5">
                <ChevronRight size={18} />
              </button>
            </>
          )}
        </div>

        {project.video ? (
          <div className="mb-8 aspect-video bg-black">
            {project.video.includes("youtube") || project.video.includes("youtu.be") || project.video.includes("vimeo") ? (
              <iframe src={project.video} title="project video" className="w-full h-full" allow="autoplay; fullscreen" />
            ) : (
              <video src={project.video} controls className="w-full h-full object-cover" />
            )}
          </div>
        ) : null}

        <h2 className="bsd text-5xl md:text-6xl text-[#F1EEE7] leading-[0.95] mb-3">{project.title}</h2>
        <div className="flex flex-wrap gap-x-6 gap-y-1 mono text-xs text-[#A9A398] mb-6 uppercase tracking-wider">
          <span>{project.year}</span>
          <span>{project.location}</span>
        </div>
        <p className="text-[#F1EEE7]/85 leading-relaxed max-w-2xl whitespace-pre-line">{project.description}</p>
      </div>
    </div>
  );
}

/* ---------- Main App ---------- */

export default function App() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);

  const [token, setToken] = useState(() => localStorage.getItem(TOKEN_KEY) || null);
  const [editMode, setEditMode] = useState(false);
  const [showLogin, setShowLogin] = useState(false);
  const [showPasswordModal, setShowPasswordModal] = useState(false);
  const [saveState, setSaveState] = useState("idle"); // idle | saving | saved | error
  const [openProject, setOpenProject] = useState(null);
  const [adminUnlocked, setAdminUnlocked] = useState(false);
  const [uploadingKey, setUploadingKey] = useState(null);

  // Load content from the API on mount.
  useEffect(() => {
    (async () => {
      try {
        const content = await getContent();
        setData(content);
      } catch (e) {
        setLoadError(true);
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  // Reveal the admin icon only via ?admin=1 in the URL, or by typing "admin" anywhere on the page.
  useEffect(() => {
    try {
      const params = new URLSearchParams(window.location.search);
      if (params.get("admin") === "1") setAdminUnlocked(true);
    } catch (e) {}

    const secret = "admin";
    let buffer = "";
    const onKeyDown = (e) => {
      if (e.key.length !== 1) return;
      buffer = (buffer + e.key.toLowerCase()).slice(-secret.length);
      if (buffer === secret) setAdminUnlocked(true);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  // If a token is already stored, treat the admin as authenticated but keep
  // edit mode off until they open it — avoids surprising a returning owner
  // by dropping them straight into edit mode.
  useEffect(() => {
    if (token) setAdminUnlocked(true);
  }, [token]);

  const update = (path, value) => {
    setData((prev) => {
      const next = structuredCloneSafe(prev);
      setDeep(next, path, value);
      return next;
    });
  };

  const updateProject = (id, field, value) => {
    setData((prev) => ({ ...prev, projects: prev.projects.map((p) => (p.id === id ? { ...p, [field]: value } : p)) }));
  };
  const updateService = (id, field, value) => {
    setData((prev) => ({ ...prev, services: prev.services.map((s) => (s.id === id ? { ...s, [field]: value } : s)) }));
  };
  const updateStat = (id, field, value) => {
    setData((prev) => ({ ...prev, about: { ...prev.about, stats: prev.about.stats.map((s) => (s.id === id ? { ...s, [field]: value } : s)) } }));
  };

  const addProject = () => {
    setData((prev) => ({
      ...prev,
      projects: [
        ...prev.projects,
        {
          id: uid("p"),
          sheet: `A-${100 + prev.projects.length + 1}`,
          title: "New Project",
          category: "Category",
          year: String(new Date().getFullYear()),
          location: "Location",
          description: "Project description.",
          cover: "https://images.unsplash.com/photo-1503387762-592deb58ef4e?q=80&w=1600&auto=format&fit=crop",
          gallery: [],
          video: "",
        },
      ],
    }));
  };
  const removeProject = (id) => setData((prev) => ({ ...prev, projects: prev.projects.filter((p) => p.id !== id) }));
  const addService = () => setData((prev) => ({ ...prev, services: [...prev.services, { id: uid("sv"), title: "New service", copy: "Description." }] }));
  const removeService = (id) => setData((prev) => ({ ...prev, services: prev.services.filter((s) => s.id !== id) }));

  const saveAll = async () => {
    if (!token) return;
    setSaveState("saving");
    try {
      await saveContent(token, data);
      setSaveState("saved");
      setTimeout(() => setSaveState("idle"), 1800);
    } catch (e) {
      setSaveState("error");
      if (e.message && e.message.toLowerCase().includes("session")) {
        localStorage.removeItem(TOKEN_KEY);
        setToken(null);
        setEditMode(false);
        setShowLogin(true);
      }
    }
  };

  const handleUpload = async (path, file) => {
    if (!token) return;
    const key = path.join(".");
    setUploadingKey(key);
    try {
      const url = await uploadImage(token, file);
      update(path, url);
    } catch (e) {
      alert(e.message || "Upload failed.");
    } finally {
      setUploadingKey(null);
    }
  };

  const logout = () => {
    localStorage.removeItem(TOKEN_KEY);
    setToken(null);
    setEditMode(false);
  };

  if (loading || !data) {
    return (
      <div className="min-h-screen bg-[#F1EEE7] flex items-center justify-center">
        {loadError ? (
          <p className="mono text-sm text-[#C24914] max-w-xs text-center px-6">
            Couldn't reach the server. Make sure the backend is running and try refreshing.
          </p>
        ) : (
          <Loader2 className="animate-spin text-[#2B4C7E]" size={28} />
        )}
      </div>
    );
  }

  const b = data.brand;
  const waHref = `https://wa.me/${(b.whatsappNumber || "").replace(/[^0-9]/g, "")}?text=${encodeURIComponent(b.whatsappMessage || "")}`;

  return (
    <div className="min-h-screen bg-[#F1EEE7] text-[#16181A]">
      {/* ---------- NAV ---------- */}
      <header className="sticky top-0 z-40 bg-[#F1EEE7]/95 backdrop-blur border-b border-[#16181A]/15">
        <div className="max-w-6xl mx-auto px-6 py-4 flex items-center justify-between">
          <a href="#top" className="bsd text-xl font-bold tracking-tight">{b.studio}</a>
          <nav className="hidden md:flex items-center gap-8 mono text-xs uppercase tracking-widest">
            <a href="#work" className="hover:text-[#2B4C7E]">Work</a>
            <a href="#about" className="hover:text-[#2B4C7E]">About</a>
            <a href="#services" className="hover:text-[#2B4C7E]">Services</a>
            <a href="#contact" className="hover:text-[#2B4C7E]">Contact</a>
          </nav>
          <a href={waHref} target="_blank" rel="noopener noreferrer" className="flex items-center gap-2 bg-[#16181A] text-[#F1EEE7] px-3.5 py-2 mono text-xs uppercase tracking-wider hover:bg-[#2B4C7E] transition-colors">
            <MessageCircle size={14} /> <span className="hidden sm:inline">WhatsApp</span>
          </a>
        </div>
      </header>

      {/* ---------- HERO ---------- */}
      <section id="top" className="relative border-b border-[#16181A]/15">
        <div className="max-w-6xl mx-auto px-6 pt-14 pb-10 grid md:grid-cols-[1.1fr_0.9fr] gap-10 items-center">
          <div>
            <CoordLabel>{b.role.toUpperCase()} — {b.location}</CoordLabel>
            {editMode ? (
              <input
                value={b.name}
                onChange={(e) => update(["brand", "name"], e.target.value)}
                className="bsd text-5xl md:text-7xl font-black leading-[0.92] mt-3 mb-4 bg-transparent border-b border-[#2B4C7E]/40 focus:border-[#2B4C7E] outline-none w-full"
              />
            ) : (
              <h1 className="bsd text-5xl md:text-7xl font-black leading-[0.92] mt-3 mb-4">{b.name}</h1>
            )}
            {editMode ? (
              <textarea
                rows={2}
                value={b.tagline}
                onChange={(e) => update(["brand", "tagline"], e.target.value)}
                className="text-lg md:text-xl text-[#16181A]/75 max-w-md mb-8 bg-white/80 border border-[#2B4C7E]/40 outline-none px-2 py-1 w-full"
              />
            ) : (
              <p className="text-lg md:text-xl text-[#16181A]/75 max-w-md mb-8">{b.tagline}</p>
            )}
            <div className="flex flex-wrap gap-3">
              <a href={waHref} target="_blank" rel="noopener noreferrer" className="flex items-center gap-2 bg-[#C24914] text-[#F1EEE7] px-5 py-3 mono text-xs uppercase tracking-wider hover:opacity-90 transition-opacity">
                <MessageCircle size={16} /> Message on WhatsApp
              </a>
              <a href="#work" className="flex items-center gap-2 border border-[#16181A] px-5 py-3 mono text-xs uppercase tracking-wider hover:bg-[#16181A] hover:text-[#F1EEE7] transition-colors">
                View work
              </a>
            </div>
          </div>

          <div className="relative">
            <div className="absolute -top-3 -left-3 w-6 h-6 border-t-2 border-l-2 border-[#2B4C7E] z-10" />
            <div className="absolute -bottom-3 -right-3 w-6 h-6 border-b-2 border-r-2 border-[#2B4C7E] z-10" />
            <img src={b.heroImage} alt={b.name} className="w-full aspect-[4/5] object-cover" />
            {editMode && (
              <EditImageBar
                url={b.heroImage}
                onUrl={(v) => update(["brand", "heroImage"], v)}
                onFile={(f) => handleUpload(["brand", "heroImage"], f)}
                uploading={uploadingKey === "brand.heroImage"}
              />
            )}
          </div>
        </div>
      </section>

      {/* ---------- WORK ---------- */}
      <section id="work" className="max-w-6xl mx-auto px-6 py-16">
        <div className="flex items-end justify-between mb-8">
          <div>
            <CoordLabel>SELECTED WORK</CoordLabel>
            <h2 className="bsd text-4xl md:text-5xl font-bold mt-1">Project Sheets</h2>
          </div>
          {editMode && (
            <button onClick={addProject} className="flex items-center gap-1.5 mono text-xs uppercase tracking-wider border border-[#16181A] px-3 py-2 hover:bg-[#16181A] hover:text-[#F1EEE7]">
              <Plus size={14} /> Add project
            </button>
          )}
        </div>

        <div className="grid sm:grid-cols-2 gap-px bg-[#16181A]/15 border border-[#16181A]/15">
          {data.projects.map((p) => (
            <div key={p.id} className="bg-[#F1EEE7] group relative">
              <button onClick={() => !editMode && setOpenProject(p)} className="block w-full text-left">
                <div className="relative overflow-hidden aspect-[4/3]">
                  <img src={p.cover} alt={p.title} className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-500" />
                  <div className="absolute top-3 left-3 mono text-[10px] tracking-widest bg-[#F1EEE7] px-2 py-1">{p.sheet}</div>
                </div>
                <div className="p-5">
                  <div className="flex justify-between mono text-[10px] uppercase tracking-wider text-[#2B4C7E] mb-1">
                    <span>{p.category}</span><span>{p.year}</span>
                  </div>
                  <h3 className="bsd text-2xl font-bold">{p.title}</h3>
                </div>
              </button>

              {editMode && (
                <div className="border-t border-[#16181A]/15 p-4 space-y-2 bg-white/60">
                  <div className="grid grid-cols-2 gap-2">
                    <EField editing value={p.title} onChange={(v) => updateProject(p.id, "title", v)} placeholder="Title" />
                    <EField editing value={p.category} onChange={(v) => updateProject(p.id, "category", v)} placeholder="Category" />
                    <EField editing value={p.year} onChange={(v) => updateProject(p.id, "year", v)} placeholder="Year" />
                    <EField editing value={p.location} onChange={(v) => updateProject(p.id, "location", v)} placeholder="Location" />
                  </div>
                  <EField editing as="textarea" value={p.description} onChange={(v) => updateProject(p.id, "description", v)} placeholder="Description" />
                  <div className="relative h-10">
                    <EditImageBar
                      url={p.cover}
                      onUrl={(v) => updateProject(p.id, "cover", v)}
                      onFile={async (f) => {
                        setUploadingKey(`project.${p.id}`);
                        try {
                          const url = await uploadImage(token, f);
                          updateProject(p.id, "cover", url);
                        } catch (e) {
                          alert(e.message || "Upload failed.");
                        } finally {
                          setUploadingKey(null);
                        }
                      }}
                      uploading={uploadingKey === `project.${p.id}`}
                    />
                  </div>
                  <EField editing value={p.video} onChange={(v) => updateProject(p.id, "video", v)} placeholder="Video URL (YouTube/Vimeo embed or .mp4)" />
                  <button onClick={() => removeProject(p.id)} className="flex items-center gap-1.5 text-[#C24914] mono text-xs uppercase tracking-wider mt-2">
                    <Trash2 size={13} /> Remove project
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>
      </section>

      {/* ---------- ABOUT ---------- */}
      <section id="about" className="border-y border-[#16181A]/15 bg-[#EAE6DC]">
        <div className="max-w-6xl mx-auto px-6 py-16 grid md:grid-cols-[0.8fr_1.2fr] gap-10">
          <div className="relative">
            <img src={data.about.portrait} alt={b.name} className="w-full aspect-[3/4] object-cover" />
            {editMode && (
              <EditImageBar
                url={data.about.portrait}
                onUrl={(v) => update(["about", "portrait"], v)}
                onFile={(f) => handleUpload(["about", "portrait"], f)}
                uploading={uploadingKey === "about.portrait"}
              />
            )}
          </div>
          <div>
            <CoordLabel>ABOUT</CoordLabel>
            <h2 className="bsd text-4xl md:text-5xl font-bold mt-1 mb-5">{b.name}</h2>
            {editMode ? (
              <EField editing as="textarea" value={data.about.text} onChange={(v) => update(["about", "text"], v)} className="min-h-[160px]" />
            ) : (
              <p className="text-[#16181A]/80 leading-relaxed whitespace-pre-line mb-8">{data.about.text}</p>
            )}

            <div className="grid grid-cols-3 gap-4 mt-8 pt-8 border-t border-[#16181A]/15">
              {data.about.stats.map((s) => (
                <div key={s.id}>
                  {editMode ? (
                    <>
                      <EField editing value={s.value} onChange={(v) => updateStat(s.id, "value", v)} className="bsd text-3xl font-bold mb-1" />
                      <EField editing value={s.label} onChange={(v) => updateStat(s.id, "label", v)} className="mono text-[10px]" />
                    </>
                  ) : (
                    <>
                      <div className="bsd text-3xl font-bold">{s.value}</div>
                      <div className="mono text-[10px] uppercase tracking-wider text-[#16181A]/60">{s.label}</div>
                    </>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ---------- SERVICES ---------- */}
      <section id="services" className="max-w-6xl mx-auto px-6 py-16">
        <div className="flex items-end justify-between mb-8">
          <div>
            <CoordLabel>SPECIFICATION</CoordLabel>
            <h2 className="bsd text-4xl md:text-5xl font-bold mt-1">Services</h2>
          </div>
          {editMode && (
            <button onClick={addService} className="flex items-center gap-1.5 mono text-xs uppercase tracking-wider border border-[#16181A] px-3 py-2 hover:bg-[#16181A] hover:text-[#F1EEE7]">
              <Plus size={14} /> Add service
            </button>
          )}
        </div>
        <div className="border-t border-[#16181A]/15">
          {data.services.map((s, i) => (
            <div key={s.id} className="grid md:grid-cols-[80px_1fr_2fr_auto] gap-4 items-start py-6 border-b border-[#16181A]/15">
              <span className="mono text-xs text-[#2B4C7E]">{String(i + 1).padStart(2, "0")}</span>
              {editMode ? (
                <EField editing value={s.title} onChange={(v) => updateService(s.id, "title", v)} className="bsd text-xl font-bold" />
              ) : (
                <h3 className="bsd text-xl font-bold">{s.title}</h3>
              )}
              {editMode ? (
                <EField editing as="textarea" value={s.copy} onChange={(v) => updateService(s.id, "copy", v)} />
              ) : (
                <p className="text-[#16181A]/75 leading-relaxed">{s.copy}</p>
              )}
              {editMode && (
                <button onClick={() => removeService(s.id)} className="text-[#C24914] justify-self-end">
                  <Trash2 size={15} />
                </button>
              )}
            </div>
          ))}
        </div>
      </section>

      {/* ---------- CONTACT ---------- */}
      <section id="contact" className="bg-[#16181A] text-[#F1EEE7]">
        <div className="max-w-6xl mx-auto px-6 py-16">
          <CoordLabel>GET IN TOUCH</CoordLabel>
          <h2 className="bsd text-4xl md:text-6xl font-black mt-2 mb-8 max-w-xl leading-[0.95]">
            Have a site, a problem, an idea? Let's talk.
          </h2>

          <a href={waHref} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-3 bg-[#C24914] text-[#F1EEE7] px-6 py-4 mono text-sm uppercase tracking-wider hover:opacity-90 transition-opacity mb-10">
            <MessageCircle size={18} /> Chat on WhatsApp
          </a>

          <div className="grid sm:grid-cols-3 gap-6 pt-8 border-t border-[#F1EEE7]/15">
            <div>
              <div className="flex items-center gap-2 mono text-[10px] uppercase tracking-widest text-[#A9A398] mb-2"><Mail size={13} /> Email</div>
              {editMode ? <EField editing value={b.email} onChange={(v) => update(["brand", "email"], v)} /> : <a href={`mailto:${b.email}`} className="hover:text-[#C24914]">{b.email}</a>}
            </div>
            <div>
              <div className="flex items-center gap-2 mono text-[10px] uppercase tracking-widest text-[#A9A398] mb-2"><Phone size={13} /> Phone</div>
              {editMode ? <EField editing value={b.phone} onChange={(v) => update(["brand", "phone"], v)} /> : <a href={`tel:${b.phone}`} className="hover:text-[#C24914]">{b.phone}</a>}
            </div>
            <div>
              <div className="flex items-center gap-2 mono text-[10px] uppercase tracking-widest text-[#A9A398] mb-2"><MapPin size={13} /> Studio</div>
              {editMode ? <EField editing value={b.location} onChange={(v) => update(["brand", "location"], v)} /> : <span>{b.location}</span>}
            </div>
          </div>

          {editMode && (
            <div className="grid sm:grid-cols-2 gap-4 mt-8 pt-8 border-t border-[#F1EEE7]/15">
              <div>
                <label className="mono text-[10px] uppercase tracking-widest text-[#A9A398] block mb-1">WhatsApp number (country code, no + or spaces)</label>
                <EField editing value={b.whatsappNumber} onChange={(v) => update(["brand", "whatsappNumber"], v)} />
              </div>
              <div>
                <label className="mono text-[10px] uppercase tracking-widest text-[#A9A398] block mb-1">Pre-filled WhatsApp message</label>
                <EField editing value={b.whatsappMessage} onChange={(v) => update(["brand", "whatsappMessage"], v)} />
              </div>
              <div>
                <label className="mono text-[10px] uppercase tracking-widest text-[#A9A398] block mb-1">Instagram URL</label>
                <EField editing value={b.instagram} onChange={(v) => update(["brand", "instagram"], v)} />
              </div>
              <div>
                <label className="mono text-[10px] uppercase tracking-widest text-[#A9A398] block mb-1">LinkedIn URL</label>
                <EField editing value={b.linkedin} onChange={(v) => update(["brand", "linkedin"], v)} />
              </div>
            </div>
          )}

          <div className="flex gap-4 mt-10">
            <a href={b.instagram} target="_blank" rel="noopener noreferrer" className="hover:text-[#C24914]"><Instagram size={18} /></a>
            <a href={b.linkedin} target="_blank" rel="noopener noreferrer" className="hover:text-[#C24914]"><Linkedin size={18} /></a>
          </div>
        </div>

        <div className="max-w-6xl mx-auto px-6 py-6 border-t border-[#F1EEE7]/10 flex justify-between mono text-[10px] uppercase tracking-widest text-[#A9A398]">
          <span>{b.studio} © {new Date().getFullYear()}</span>
          <span>Sheet A-000 / Cover</span>
        </div>
      </section>

      {/* ---------- ADMIN DOCK ---------- */}
      {/* Hidden from normal visitors. Reveal by adding ?admin=1 to the URL, or typing "admin" anywhere on the page. */}
      {(adminUnlocked || editMode) && (
        <div className="fixed bottom-4 right-4 z-50 flex flex-col items-end gap-2">
          {editMode && (
            <div className="bg-[#16181A] text-[#F1EEE7] mono text-xs px-4 py-2.5 flex items-center gap-3 shadow-lg flex-wrap justify-end">
              <span className="hidden sm:inline">Editing live</span>
              <button onClick={saveAll} disabled={saveState === "saving"} className="flex items-center gap-1.5 bg-[#2B4C7E] px-3 py-1.5 hover:bg-[#2B4C7E]/80 disabled:opacity-60">
                {saveState === "saving" && <Loader2 size={13} className="animate-spin" />}
                {saveState === "saving" ? "Saving" : saveState === "saved" ? "Saved" : saveState === "error" ? "Retry save" : "Save changes"}
              </button>
              <button onClick={() => setShowPasswordModal(true)} className="flex items-center gap-1.5 border border-[#F1EEE7]/30 px-3 py-1.5 hover:bg-[#F1EEE7]/10">
                <KeyRound size={13} /> Password
              </button>
              <button onClick={() => setEditMode(false)} className="flex items-center gap-1.5 border border-[#F1EEE7]/30 px-3 py-1.5 hover:bg-[#F1EEE7]/10">
                <LogOut size={13} /> Exit
              </button>
            </div>
          )}
          {!editMode && (
            <button
              onClick={() => (token ? setEditMode(true) : setShowLogin(true))}
              className="w-10 h-10 rounded-full bg-[#16181A] text-[#F1EEE7] flex items-center justify-center shadow-lg hover:bg-[#2B4C7E] transition-colors"
              title="Site admin"
            >
              {token ? <Pencil size={15} /> : <Settings size={15} />}
            </button>
          )}
        </div>
      )}

      {saveState === "error" && (
        <div className="fixed bottom-20 right-4 z-50 bg-[#C24914] text-white mono text-xs px-4 py-2 max-w-xs">
          Couldn't save — check your connection and try again.
        </div>
      )}

      {showLogin && (
        <LoginModal
          onClose={() => setShowLogin(false)}
          onSuccess={(tok) => { setToken(tok); setEditMode(true); setShowLogin(false); }}
        />
      )}

      {showPasswordModal && token && (
        <ChangePasswordModal token={token} onClose={() => setShowPasswordModal(false)} />
      )}

      {openProject && <ProjectModal project={openProject} onClose={() => setOpenProject(null)} />}
    </div>
  );
}
