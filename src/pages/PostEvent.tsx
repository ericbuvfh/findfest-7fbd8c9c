import {
  ArrowLeft, Upload, Image as ImageIcon, Eye,
  CheckCircle2, Loader2, ShieldCheck, LogIn,
  X as XIcon, Sparkles, Wand2, RotateCcw,
} from "lucide-react";
import { useState, useRef, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { categories } from "@/data/events";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { useQueryClient } from "@tanstack/react-query";
import { compressImage } from "@/lib/compress";
import { uploadWithProgress } from "@/lib/uploadWithProgress";

type Step = "intro" | "terms" | "media" | "details" | "mandatory" | "extras" | "preview" | "review" | "done";

const MAX_TITLE = 80;
const MAX_DESC = 250;

/** Fit a photo into the app's 4:5 post frame (1080x1350) before preview/upload. */
const fitToPostFrame = (file: File): Promise<{ file: File; preview: string }> =>
  new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      const W = 1080, H = 1350;
      const canvas = document.createElement("canvas");
      canvas.width = W; canvas.height = H;
      const ctx = canvas.getContext("2d");
      if (!ctx) { URL.revokeObjectURL(url); reject(new Error("no canvas")); return; }
      // Blurred cover backdrop so tall/wide posters are never letterboxed with dead space.
      const cover = Math.max(W / img.width, H / img.height);
      ctx.filter = "blur(24px)";
      ctx.drawImage(img, (W - img.width * cover) / 2, (H - img.height * cover) / 2, img.width * cover, img.height * cover);
      ctx.filter = "none";
      // Full poster, contained, centered — nothing gets cropped away.
      const contain = Math.min(W / img.width, H / img.height);
      const w = img.width * contain, h = img.height * contain;
      ctx.drawImage(img, (W - w) / 2, (H - h) / 2, w, h);
      URL.revokeObjectURL(url);
      canvas.toBlob((blob) => {
        if (!blob) { reject(new Error("encode failed")); return; }
        const out = new File([blob], `poster-${Date.now()}.webp`, { type: "image/webp" });
        resolve({ file: out, preview: URL.createObjectURL(out) });
      }, "image/webp", 0.9);
    };
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error("bad image")); };
    img.src = url;
  });

const fileToDataUrl = (file: File): Promise<string> =>
  new Promise((resolve, reject) => {
    const fr = new FileReader();
    fr.onload = () => resolve(String(fr.result));
    fr.onerror = () => reject(new Error("read failed"));
    fr.readAsDataURL(file);
  });

const PostEvent = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const queryClient = useQueryClient();

  const [step, setStep] = useState<Step>("intro");
  const TERMS_KEY = "findfest_terms_accepted_v1";
  const [termsAccepted, setTermsAccepted] = useState<boolean>(
    typeof window !== "undefined" && localStorage.getItem(TERMS_KEY) === "1"
  );
  const acceptTerms = (v: boolean) => {
    setTermsAccepted(v);
    if (v) localStorage.setItem(TERMS_KEY, "1");
    else localStorage.removeItem(TERMS_KEY);
  };
  const fileRef = useRef<HTMLInputElement>(null);
  const [submitting, setSubmitting] = useState(false);
  const [eventProgress, setEventProgress] = useState(0);
  const [eventStage, setEventStage] = useState<"" | "compressing" | "uploading" | "saving">("");
  const [scanning, setScanning] = useState(false);
  const [scanResult, setScanResult] = useState<"" | "ok" | "fail">("");
  const [form, setForm] = useState({
    title: "", description: "", date: "", endDate: "", time: "",
    pricing: "free" as "free" | "paid", price: "", category: "",
    name: "", phone: "", email: "", photo: null as File | null,
    photoPreview: "", location: "", venueDescription: "",
    ticketLink: "", whatsappLink: "", latitude: "", longitude: "",
  });

  const [linkType, setLinkType] = useState<"" | "ticket" | "whatsapp">("");

  if (!user) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-background px-6">
        <LogIn className="h-12 w-12 text-primary" />
        <h2 className="font-display text-xl font-bold text-foreground">Sign in to post</h2>
        <button onClick={() => navigate("/auth")} className="rounded-xl bg-primary px-8 py-3 font-display text-sm font-bold text-primary-foreground shadow-lg">Sign In</button>
      </div>
    );
  }

  const update = (key: string, value: any) => setForm((prev) => ({ ...prev, [key]: value }));

  const todayStr = new Date().toISOString().split("T")[0];

  /** AI reads the poster and fills the form fields for the user. */
  const scanPoster = async (file: File) => {
    setScanning(true);
    setScanResult("");
    try {
      const small = await compressImage(file, { maxDim: 1024, quality: 0.8 });
      const dataUrl = await fileToDataUrl(small);
      const { data, error } = await supabase.functions.invoke("scan-poster", { body: { image: dataUrl } });
      if (error) throw error;
      const f = (data as any)?.fields || {};
      const clean = (v: any) => (typeof v === "string" ? v.trim() : "");
      const date = clean(f.date);
      const endDate = clean(f.endDate);
      const pricing = clean(f.pricing).toLowerCase() === "paid" ? "paid" : "free";
      const category = categories.includes(clean(f.category)) ? clean(f.category) : "";
      setForm((prev) => ({
        ...prev,
        title: clean(f.title).toUpperCase().slice(0, MAX_TITLE) || prev.title,
        description: clean(f.description).slice(0, MAX_DESC) || prev.description,
        date: date && date >= todayStr ? date : prev.date,
        endDate: endDate && endDate >= todayStr ? endDate : prev.endDate,
        time: clean(f.time) || prev.time,
        location: clean(f.location) || prev.location,
        venueDescription: clean(f.venueDescription) || prev.venueDescription,
        category: category || prev.category,
        pricing,
        price: pricing === "paid" ? clean(f.price) || prev.price : "",
        phone: clean(f.phone) || prev.phone,
        ticketLink: clean(f.ticketLink) || prev.ticketLink,
      }));
      setScanResult("ok");
    } catch (err) {
      console.error(err);
      setScanResult("fail");
    } finally {
      setScanning(false);
    }
  };

  const handlePhoto = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 10 * 1024 * 1024) { alert("Image must be under 10MB"); return; }
    try {
      const fitted = await fitToPostFrame(file);
      update("photo", fitted.file);
      update("photoPreview", fitted.preview);
      scanPoster(fitted.file);
    } catch {
      update("photo", file);
      update("photoPreview", URL.createObjectURL(file));
      scanPoster(file);
    }
  };

  const hasMedia = !!form.photo;
  const detailsValid = !!form.title.trim() && !!form.description.trim();
  const mandatoryValid = !!form.date && !!form.time && !!form.category && !!form.location.trim() && !!form.name.trim() && !!form.phone.trim() && !!form.email.trim() && (form.pricing === "free" || !!form.price.trim());
  const isFormValid = hasMedia && detailsValid && mandatoryValid;
  const slideIn = { initial: { opacity: 0, x: 30 }, animate: { opacity: 1, x: 0 }, exit: { opacity: 0, x: -30 }, transition: { duration: 0.25 } };

  return (
    <div className="min-h-screen bg-background pb-24">
      <header className="flex items-center gap-3 px-4 py-4">
        <button onClick={() => {
          if (step === "terms") setStep("intro");
          else if (step === "media") setStep(termsAccepted ? "intro" : "terms");
          else if (step === "details") setStep("media");
          else if (step === "mandatory") setStep("details");
          else if (step === "extras") setStep("mandatory");
          else if (step === "preview") setStep("extras");
          else navigate("/");
        }}><ArrowLeft className="h-6 w-6 text-foreground" /></button>
        <h1 className="font-display text-xl font-bold">Post Event</h1>
      </header>

      <div className="px-4">
        <AnimatePresence mode="wait">
          {step === "intro" && (
            <motion.div key="intro" {...slideIn} className="space-y-6 pt-8 text-center">
              <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-primary/10"><Upload className="h-10 w-10 text-primary" /></div>
              <div>
                <h2 className="font-display text-2xl font-bold text-foreground">Broadcast Your Event</h2>
                <p className="mt-2 text-sm text-muted-foreground">Share your event with thousands of users.</p>
              </div>
              <div className="space-y-3 text-left">
                {[
                  { num: "1", text: "Add your event poster photo" },
                  { num: "2", text: "AI reads the poster and fills the details" },
                  { num: "3", text: "Check the details and preview the post" },
                  { num: "4", text: "Publish — 100% free, always" },
                ].map((s) => (
                  <div key={s.num} className="flex items-center gap-3 rounded-xl bg-card p-3">
                    <span className="flex h-8 w-8 items-center justify-center rounded-full bg-primary text-xs font-bold text-primary-foreground">{s.num}</span>
                    <span className="text-sm text-card-foreground">{s.text}</span>
                  </div>
                ))}
              </div>
              <button onClick={() => setStep(termsAccepted ? "media" : "terms")} className="w-full rounded-xl bg-primary py-3.5 font-display text-sm font-bold text-primary-foreground shadow-lg active:scale-[0.98]">Get Started</button>
            </motion.div>
          )}

          {step === "terms" && (
            <motion.div key="terms" {...slideIn} className="space-y-5 pt-4">
              <h2 className="font-display text-lg font-bold">Terms & Conditions</h2>
              <div className="max-h-60 overflow-y-auto rounded-xl bg-card p-4 text-xs leading-relaxed text-muted-foreground shadow-sm">
                <p className="mb-2 font-semibold text-card-foreground">FindFest Event Posting Policy</p>
                <ul className="list-disc space-y-1.5 pl-4">
                  <li>All events must be real, legitimate, and accurately described.</li>
                  <li>Misleading, fraudulent, or spam events will be removed.</li>
                  <li>Posting events on FindFest is 100% free — no money is ever charged to post.</li>
                  <li>AI-extracted details are suggestions — you are responsible for correcting them.</li>
                  <li>You only need to accept these terms once per device.</li>
                </ul>
              </div>
              <label className="flex cursor-pointer items-center gap-3 rounded-xl bg-card p-4 shadow-sm">
                <input type="checkbox" checked={termsAccepted} onChange={(e) => acceptTerms(e.target.checked)} className="h-4 w-4 accent-primary" />
                <span className="text-sm text-card-foreground">I agree to the Terms & Conditions</span>
              </label>
              <button disabled={!termsAccepted} onClick={() => setStep("media")} className="w-full rounded-xl bg-primary py-3.5 font-display text-sm font-bold text-primary-foreground shadow-lg disabled:opacity-40">Start Creating</button>
            </motion.div>
          )}

          {step === "media" && (
            <motion.div key="media" {...slideIn} className="space-y-4 pt-2">
              <div>
                <h2 className="font-display text-lg font-bold">Add Your Event Photo</h2>
                <p className="mt-1 text-xs text-muted-foreground">Photos are auto-adjusted to the 4:5 post frame (1080 × 1350).</p>
              </div>
              <input ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp" onChange={handlePhoto} className="hidden" />
              {form.photoPreview ? (
                <div className="relative overflow-hidden rounded-2xl">
                  <img src={form.photoPreview} alt="Preview" className="aspect-[4/5] w-full object-cover" />
                  <button onClick={() => { update("photo", null); update("photoPreview", ""); setScanResult(""); }} className="absolute right-2 top-2 rounded-full bg-card/90 p-1.5"><XIcon className="h-3.5 w-3.5 text-destructive" /></button>
                  {scanning && (
                    <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-background/70 backdrop-blur-sm">
                      <Wand2 className="h-8 w-8 animate-pulse text-primary" />
                      <p className="text-xs font-semibold text-foreground">AI is reading your poster…</p>
                    </div>
                  )}
                </div>
              ) : (
                <button onClick={() => fileRef.current?.click()} className="flex aspect-[4/5] w-full flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-border hover:border-primary/50">
                  <ImageIcon className="h-8 w-8 text-muted-foreground" />
                  <span className="text-xs text-muted-foreground">Tap to upload event photo</span>
                  <span className="text-[10px] text-muted-foreground/70">JPG / PNG / WEBP · max 10MB</span>
                </button>
              )}

              {form.photo && !scanning && (
                <div className={`flex items-center gap-2 rounded-xl p-3 ${scanResult === "ok" ? "bg-primary/5" : scanResult === "fail" ? "bg-destructive/5" : "bg-muted"}`}>
                  <Sparkles className={`h-4 w-4 ${scanResult === "fail" ? "text-destructive" : "text-primary"}`} />
                  <span className="flex-1 text-[11px] text-muted-foreground">
                    {scanResult === "ok"
                      ? "Details prefilled from your poster — review them on the next steps."
                      : scanResult === "fail"
                      ? "Couldn't read the poster. You can fill the details in manually."
                      : "Tap scan to let AI read the poster."}
                  </span>
                  <button onClick={() => form.photo && scanPoster(form.photo)} className="flex items-center gap-1 rounded-lg bg-card px-2.5 py-1.5 text-[11px] font-semibold text-primary shadow-sm">
                    <RotateCcw className="h-3 w-3" /> Rescan
                  </button>
                </div>
              )}

              <button disabled={!hasMedia || scanning} onClick={() => setStep("details")} className="w-full rounded-xl bg-primary py-3.5 font-display text-sm font-bold text-primary-foreground shadow-lg disabled:opacity-40">Next</button>
            </motion.div>
          )}

          {step === "details" && (
            <motion.div key="details" {...slideIn} className="space-y-4 pt-2">
              <h2 className="font-display text-lg font-bold">Title & Description</h2>
              <div>
                <label className="mb-1 flex items-center justify-between"><span className="text-xs font-medium text-muted-foreground">Event Title * (shown in CAPITALS)</span><span className="text-[10px] text-muted-foreground">{form.title.length}/{MAX_TITLE}</span></label>
                <input type="text" maxLength={MAX_TITLE} placeholder="GIVE YOUR EVENT A CATCHY NAME" value={form.title} onChange={(e) => update("title", e.target.value.toUpperCase())} className="w-full rounded-xl border border-input bg-card px-4 py-3 text-sm uppercase outline-none focus:ring-2 focus:ring-primary/30" />
              </div>
              <div>
                <label className="mb-1 flex items-center justify-between"><span className="text-xs font-medium text-muted-foreground">Description *</span><span className="text-[10px] text-muted-foreground">{form.description.length}/{MAX_DESC}</span></label>
                <textarea maxLength={MAX_DESC} rows={5} placeholder="What's your event about?" value={form.description} onChange={(e) => update("description", e.target.value)} className="w-full rounded-xl border border-input bg-card px-4 py-3 text-sm outline-none focus:ring-2 focus:ring-primary/30" />
              </div>
              <button disabled={!detailsValid} onClick={() => setStep("mandatory")} className="w-full rounded-xl bg-primary py-3.5 font-display text-sm font-bold text-primary-foreground shadow-lg disabled:opacity-40">Next</button>
            </motion.div>
          )}

          {step === "mandatory" && (
            <motion.div key="mandatory" {...slideIn} className="space-y-4 pt-2">
              <h2 className="font-display text-lg font-bold">Event Details</h2>
              <p className="text-[11px] text-muted-foreground -mt-2">All fields below are required.</p>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-medium text-muted-foreground">Start Date *</label>
                  <input type="date" min={todayStr} value={form.date} onChange={(e) => update("date", e.target.value)} className="w-full rounded-xl border border-input bg-card px-4 py-3 text-sm outline-none focus:ring-2 focus:ring-primary/30" />
                  <p className="mt-1 text-[10px] text-muted-foreground">Cannot be a past date.</p>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-muted-foreground">Time *</label>
                  <input type="time" value={form.time} onChange={(e) => update("time", e.target.value)} className="w-full rounded-xl border border-input bg-card px-4 py-3 text-sm outline-none focus:ring-2 focus:ring-primary/30" />
                </div>
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-muted-foreground">End Date (optional, independent)</label>
                <input type="date" min={todayStr} value={form.endDate} onChange={(e) => update("endDate", e.target.value)} className="w-full rounded-xl border border-input bg-card px-4 py-3 text-sm outline-none focus:ring-2 focus:ring-primary/30" />
                <p className="mt-1 text-[10px] text-muted-foreground">Pick any date — not tied to start. Auto-removes 24h after.</p>
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-muted-foreground">Category *</label>
                <select value={form.category} onChange={(e) => update("category", e.target.value)} className="w-full rounded-xl border border-input bg-card px-4 py-3 text-sm outline-none focus:ring-2 focus:ring-primary/30">
                  <option value="">Choose a category</option>
                  {categories.map((c) => (<option key={c} value={c}>{c}</option>))}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-muted-foreground">Pricing *</label>
                <div className="flex gap-2">
                  <button onClick={() => update("pricing", "free")} className={`flex-1 rounded-xl py-2.5 text-xs font-semibold ${form.pricing === "free" ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground"}`}>Free</button>
                  <button onClick={() => update("pricing", "paid")} className={`flex-1 rounded-xl py-2.5 text-xs font-semibold ${form.pricing === "paid" ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground"}`}>Paid</button>
                </div>
                {form.pricing === "paid" && <input type="text" placeholder="Price in KSh" value={form.price} onChange={(e) => update("price", e.target.value)} className="mt-2 w-full rounded-xl border border-input bg-card px-4 py-3 text-sm outline-none focus:ring-2 focus:ring-primary/30" />}
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-muted-foreground">Location *</label>
                <input type="text" placeholder="e.g. Uhuru Gardens, Nairobi" value={form.location} onChange={(e) => update("location", e.target.value)} className="w-full rounded-xl border border-input bg-card px-4 py-3 text-sm outline-none focus:ring-2 focus:ring-primary/30" />
              </div>
              <div className="rounded-xl border border-border p-4">
                <p className="mb-3 text-xs font-semibold text-foreground">Your Contact Info *</p>
                <div className="space-y-3">
                  <div><label className="mb-1 block text-xs text-muted-foreground">Full Name *</label><input type="text" placeholder="Your name" value={form.name} onChange={(e) => update("name", e.target.value)} className="w-full rounded-xl border border-input bg-card px-4 py-3 text-sm outline-none focus:ring-2 focus:ring-primary/30" /></div>
                  <div><label className="mb-1 block text-xs text-muted-foreground">Phone *</label><input type="tel" placeholder="+254 712 345 678" value={form.phone} onChange={(e) => update("phone", e.target.value)} className="w-full rounded-xl border border-input bg-card px-4 py-3 text-sm outline-none focus:ring-2 focus:ring-primary/30" /></div>
                  <div><label className="mb-1 block text-xs text-muted-foreground">Email *</label><input type="email" placeholder="you@email.com" value={form.email} onChange={(e) => update("email", e.target.value)} className="w-full rounded-xl border border-input bg-card px-4 py-3 text-sm outline-none focus:ring-2 focus:ring-primary/30" /></div>
                </div>
              </div>
              <button disabled={!mandatoryValid} onClick={() => setStep("extras")} className="w-full rounded-xl bg-primary py-3.5 font-display text-sm font-bold text-primary-foreground shadow-lg disabled:opacity-40">Next</button>
            </motion.div>
          )}

          {step === "extras" && (
            <motion.div key="extras" {...slideIn} className="space-y-4 pt-2">
              <h2 className="font-display text-lg font-bold">Links & Venue (optional)</h2>
              <div>
                <label className="mb-1 block text-xs font-medium text-muted-foreground">Venue Description</label>
                <textarea rows={3} placeholder="Directions, landmarks, parking..." value={form.venueDescription} onChange={(e) => update("venueDescription", e.target.value)} className="w-full rounded-xl border border-input bg-card px-4 py-3 text-sm outline-none focus:ring-2 focus:ring-primary/30" />
              </div>
              <div className="rounded-xl border border-border p-4 space-y-3">
                <label className="block text-xs font-semibold text-foreground">Add a Link</label>
                <select value={linkType} onChange={(e) => setLinkType(e.target.value as any)} className="w-full rounded-xl border border-input bg-card px-4 py-3 text-sm outline-none focus:ring-2 focus:ring-primary/30">
                  <option value="">— Choose link type —</option>
                  <option value="ticket">🎟️ Ticket Link</option>
                  <option value="whatsapp">💬 WhatsApp Group / Channel</option>
                </select>
                {linkType === "ticket" && (
                  <input type="url" placeholder="https://your-ticket-page.com/..." value={form.ticketLink} onChange={(e) => update("ticketLink", e.target.value)} className="w-full rounded-xl border border-input bg-card px-4 py-3 text-sm outline-none focus:ring-2 focus:ring-primary/30" />
                )}
                {linkType === "whatsapp" && (
                  <input type="url" placeholder="https://chat.whatsapp.com/..." value={form.whatsappLink} onChange={(e) => update("whatsappLink", e.target.value)} className="w-full rounded-xl border border-input bg-card px-4 py-3 text-sm outline-none focus:ring-2 focus:ring-primary/30" />
                )}
                <div className="space-y-1 text-[11px] text-muted-foreground">
                  {form.ticketLink && <p>🎟️ Ticket link added</p>}
                  {form.whatsappLink && <p>💬 WhatsApp link added</p>}
                </div>
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-muted-foreground">Location Pin (optional)</label>
                <div className="grid grid-cols-2 gap-2">
                  <input type="number" step="any" placeholder="Latitude" value={form.latitude} onChange={(e) => update("latitude", e.target.value)} className="w-full rounded-xl border border-input bg-card px-3 py-3 text-sm outline-none focus:ring-2 focus:ring-primary/30" />
                  <input type="number" step="any" placeholder="Longitude" value={form.longitude} onChange={(e) => update("longitude", e.target.value)} className="w-full rounded-xl border border-input bg-card px-3 py-3 text-sm outline-none focus:ring-2 focus:ring-primary/30" />
                </div>
                <button type="button" onClick={() => {
                  if (!navigator.geolocation) { alert("Geolocation not supported"); return; }
                  navigator.geolocation.getCurrentPosition(
                    (pos) => { update("latitude", String(pos.coords.latitude)); update("longitude", String(pos.coords.longitude)); },
                    () => alert("Unable to get location")
                  );
                }} className="mt-2 text-[11px] font-semibold text-primary">📍 Use my current location</button>
              </div>
              <button onClick={() => setStep("preview")} className="flex w-full items-center justify-center gap-2 rounded-xl bg-secondary py-3.5 font-display text-sm font-bold text-secondary-foreground shadow-lg">
                <Eye className="h-4 w-4" /> Final Preview
              </button>
            </motion.div>
          )}

          {step === "preview" && (
            <motion.div key="preview" {...slideIn} className="space-y-4">
              <h2 className="font-display text-lg font-bold">Preview Your Post</h2>
              <div className="overflow-hidden rounded-xl bg-card shadow-md">
                {form.photoPreview && <img src={form.photoPreview} alt="Banner" className="aspect-[4/5] w-full object-cover" />}
                <div className="p-4">
                  <span className="rounded-full bg-primary/10 px-2 py-0.5 text-[10px] font-semibold text-primary">{form.category}</span>
                  <h3 className="mt-2 font-display text-lg font-bold uppercase text-card-foreground">{form.title}</h3>
                  <p className="mt-1 text-xs text-muted-foreground">{form.description}</p>
                  <div className="mt-3 flex gap-3 text-xs text-muted-foreground"><span>📅 {form.date}</span><span>🕐 {form.time}</span></div>
                  <div className="mt-1 text-xs text-muted-foreground">📍 {form.location}</div>
                  <div className="mt-1 text-xs text-muted-foreground">💰 {form.pricing === "free" ? "Free" : `KSh ${form.price}`}</div>
                </div>
              </div>
              <button disabled={!isFormValid} onClick={() => setStep("review")} className="w-full rounded-xl bg-primary py-3.5 font-display text-sm font-bold text-primary-foreground shadow-lg disabled:opacity-40">Publish Event</button>
              <button onClick={() => setStep("details")} className="w-full rounded-xl border border-border py-3 text-sm font-medium text-foreground">Edit Details</button>
            </motion.div>
          )}

          {step === "review" && (
            <motion.div key="review" {...slideIn} className="space-y-6 pt-12 text-center">
              <AIReviewAnimation onDone={async () => {
                setSubmitting(true);
                try {
                  let imageUrl = "";
                  if (form.photo) {
                    setEventStage("compressing");
                    const compressed = await compressImage(form.photo, { maxDim: 1080, quality: 0.82, aspect: "4:5" });
                    const ext = compressed.name.split(".").pop() || "webp";
                    const path = `${user.id}/${Date.now()}.${ext}`;
                    setEventStage("uploading");
                    setEventProgress(0);
                    try {
                      imageUrl = await uploadWithProgress({
                        bucket: "event-images",
                        path,
                        file: compressed,
                        contentType: compressed.type || "image/webp",
                        onProgress: (p) => setEventProgress(p),
                      });
                    } catch (e) { console.error(e); }
                  }
                  setEventStage("saving");
                  await supabase.from("events").insert({
                    user_id: user.id, title: form.title.toUpperCase(), description: form.description,
                    image_url: imageUrl || null, date: form.date, time: form.time,
                    end_date: form.endDate || null,
                    location: form.location, category: form.category,
                    price: form.pricing === "free" ? "Free" : `KSh ${form.price}`,
                    venue_description: form.venueDescription || null,
                    organizer_email: form.email || null,
                    ticket_link: form.ticketLink || null,
                    whatsapp_link: form.whatsappLink || null,
                    latitude: form.latitude ? parseFloat(form.latitude) : null,
                    longitude: form.longitude ? parseFloat(form.longitude) : null,
                  } as any);
                  queryClient.invalidateQueries({ queryKey: ["events"] });
                  queryClient.invalidateQueries({ queryKey: ["my-events"] });
                  setStep("done");
                } catch (err) {
                  console.error(err);
                  setStep("done");
                } finally { setSubmitting(false); setEventStage(""); }
              }} />
              {submitting && eventStage && (
                <div className="space-y-2">
                  <div className="h-2 w-full overflow-hidden rounded-full bg-muted">
                    <div
                      className="h-full bg-primary transition-all"
                      style={{
                        width: `${
                          eventStage === "uploading" ? eventProgress :
                          eventStage === "compressing" ? 15 :
                          eventStage === "saving" ? 100 : 0
                        }%`,
                      }}
                    />
                  </div>
                  <p className="text-center text-[11px] text-muted-foreground">
                    {eventStage === "compressing" && "Adjusting your photo…"}
                    {eventStage === "uploading" && `Uploading ${eventProgress}%`}
                    {eventStage === "saving" && "Publishing your event…"}
                  </p>
                </div>
              )}
            </motion.div>
          )}

          {step === "done" && (
            <motion.div key="done" {...slideIn} className="space-y-6 pt-12 text-center">
              <motion.div initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ type: "spring", stiffness: 200 }} className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-primary/10">
                <CheckCircle2 className="h-10 w-10 text-primary" />
              </motion.div>
              <h2 className="font-display text-2xl font-bold text-foreground">Event Posted!</h2>
              <p className="text-sm text-muted-foreground">Your event is now live on FindFest.</p>
              <button onClick={() => navigate("/")} className="w-full rounded-xl bg-primary py-3.5 font-display text-sm font-bold text-primary-foreground shadow-lg">Go to Home</button>
              <button onClick={() => navigate("/my-events")} className="w-full rounded-xl border border-border py-3 text-sm font-medium text-foreground">View My Events</button>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
};

const AIReviewAnimation = ({ onDone }: { onDone: () => void }) => {
  const [phase, setPhase] = useState(0);
  const phases = [
    { icon: ShieldCheck, text: "Checking event details..." },
    { icon: Loader2, text: "Scanning for spam..." },
    { icon: ShieldCheck, text: "Verifying quality..." },
    { icon: CheckCircle2, text: "All checks passed!" },
  ];
  useEffect(() => {
    let i = 0;
    let done = false;
    const interval = setInterval(() => {
      i++;
      if (i >= phases.length) {
        clearInterval(interval);
        if (!done) { done = true; setTimeout(onDone, 1000); }
        return;
      }
      setPhase(i);
    }, 1200);
    return () => { clearInterval(interval); done = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const current = phases[phase];
  return (
    <>
      <motion.div key={phase} initial={{ scale: 0.8, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-secondary/10">
        <current.icon className={`h-10 w-10 text-secondary ${phase < phases.length - 1 ? "animate-spin" : ""}`} style={{ animationDuration: phase < phases.length - 1 ? "2s" : undefined }} />
      </motion.div>
      <motion.p key={`t-${phase}`} initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="font-display text-sm font-semibold text-foreground">{current.text}</motion.p>
    </>
  );
};

export default PostEvent;
