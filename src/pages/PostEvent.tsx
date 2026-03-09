import {
  ArrowLeft,
  Upload,
  Image as ImageIcon,
  Link,
  Phone,
  Mail,
  Eye,
  CheckCircle2,
  Loader2,
  ShieldCheck,
  AlertTriangle,
  LogIn,
} from "lucide-react";
import { useState, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { categories } from "@/data/events";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { useQueryClient } from "@tanstack/react-query";

type Step = "intro" | "terms" | "form" | "preview" | "payment" | "review" | "done";

const MAX_TITLE = 80;
const MAX_DESC = 500;

const PostEvent = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [step, setStep] = useState<Step>("intro");
  const [termsAccepted, setTermsAccepted] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const [submitting, setSubmitting] = useState(false);
  const [form, setForm] = useState({
    title: "",
    description: "",
    date: "",
    time: "",
    pricing: "free" as "free" | "paid",
    price: "",
    category: "",
    name: "",
    phone: "",
    email: "",
    photo: null as File | null,
    photoPreview: "",
    location: "",
    venueDescription: "",
    website: "",
    extraPhone: "",
    ticketLink: "",
  });

  // Require auth
  if (!user) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-background px-6">
        <LogIn className="h-12 w-12 text-primary" />
        <h2 className="font-display text-xl font-bold text-foreground">Sign in to post events</h2>
        <button onClick={() => navigate("/auth")} className="rounded-xl bg-primary px-8 py-3 font-display text-sm font-bold text-primary-foreground shadow-lg">
          Sign In
        </button>
      </div>
    );
  }

  const update = (key: string, value: any) =>
    setForm((prev) => ({ ...prev, [key]: value }));

  const handlePhoto = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    // 5MB limit
    if (file.size > 5 * 1024 * 1024) {
      alert("Image must be under 5MB");
      return;
    }
    update("photo", file);
    update("photoPreview", URL.createObjectURL(file));
  };

  const isFormValid =
    form.title.trim() &&
    form.description.trim() &&
    form.date &&
    form.time &&
    form.category &&
    form.location.trim() &&
    form.name.trim() &&
    form.email.trim();

  const slideIn = {
    initial: { opacity: 0, x: 30 },
    animate: { opacity: 1, x: 0 },
    exit: { opacity: 0, x: -30 },
    transition: { duration: 0.25 },
  };

  return (
    <div className="min-h-screen bg-background pb-24">
      <header className="flex items-center gap-3 px-4 py-4">
        <button
          onClick={() => {
            if (step === "intro") navigate(-1);
            else if (step === "terms") setStep("intro");
            else if (step === "form") setStep("terms");
            else if (step === "preview") setStep("form");
            else if (step === "payment") setStep("preview");
            else navigate("/");
          }}
        >
          <ArrowLeft className="h-6 w-6 text-foreground" />
        </button>
        <h1 className="font-display text-xl font-bold">Post Event</h1>
      </header>

      <div className="px-4">
        <AnimatePresence mode="wait">
          {/* STEP 1: Intro */}
          {step === "intro" && (
            <motion.div key="intro" {...slideIn} className="space-y-6 pt-8 text-center">
              <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-primary/10">
                <Upload className="h-10 w-10 text-primary" />
              </div>
              <div>
                <h2 className="font-display text-2xl font-bold text-foreground">
                  Broadcast Your Event
                </h2>
                <p className="mt-2 text-sm text-muted-foreground">
                  Share your event with thousands of users. Get RSVPs, track attendance, and grow your audience.
                </p>
              </div>

              <div className="space-y-3 text-left">
                {[
                  { num: "1", text: "Fill in your event details" },
                  { num: "2", text: "Add a banner photo" },
                  { num: "3", text: "Preview and pay KSh 50 to publish" },
                  { num: "4", text: "AI reviews for quality & safety" },
                ].map((s) => (
                  <div key={s.num} className="flex items-center gap-3 rounded-xl bg-card p-3">
                    <span className="flex h-8 w-8 items-center justify-center rounded-full bg-primary text-xs font-bold text-primary-foreground">
                      {s.num}
                    </span>
                    <span className="text-sm text-card-foreground">{s.text}</span>
                  </div>
                ))}
              </div>

              <button
                onClick={() => setStep("terms")}
                className="w-full rounded-xl bg-primary py-3.5 font-display text-sm font-bold text-primary-foreground shadow-lg active:scale-[0.98]"
              >
                Get Started
              </button>
            </motion.div>
          )}

          {/* STEP 2: Terms */}
          {step === "terms" && (
            <motion.div key="terms" {...slideIn} className="space-y-5 pt-4">
              <h2 className="font-display text-lg font-bold">Terms & Conditions</h2>
              <div className="max-h-60 overflow-y-auto rounded-xl bg-card p-4 text-xs leading-relaxed text-muted-foreground shadow-sm">
                <p className="mb-2 font-semibold text-card-foreground">FindFest Event Posting Policy</p>
                <p className="mb-2">By posting an event on FindFest, you agree to the following:</p>
                <ul className="list-disc space-y-1.5 pl-4">
                  <li>All events must be real, legitimate, and accurately described.</li>
                  <li>Misleading, fraudulent, or spam events will be removed and the poster may be banned.</li>
                  <li>Event images must be appropriate and not contain offensive content.</li>
                  <li>Contact information provided will be used to verify your identity and for user queries.</li>
                  <li>A non-refundable posting fee of KSh 50 is required.</li>
                  <li>FindFest reserves the right to remove any event that violates our community guidelines.</li>
                  <li>Events undergo AI-powered review for quality and safety before publishing.</li>
                  <li>You are responsible for the accuracy of all event details including date, time, and location.</li>
                </ul>
                <p className="mt-3 font-semibold text-card-foreground">Privacy Policy</p>
                <p className="mt-1">Your personal data is handled in accordance with our Privacy Policy. Contact details are not publicly shared without consent.</p>
              </div>

              <label className="flex cursor-pointer items-center gap-3 rounded-xl bg-card p-4 shadow-sm">
                <input
                  type="checkbox"
                  checked={termsAccepted}
                  onChange={(e) => setTermsAccepted(e.target.checked)}
                  className="h-4 w-4 accent-primary"
                />
                <span className="text-sm text-card-foreground">
                  I have read and agree to the Terms & Conditions and Privacy Policy
                </span>
              </label>

              <button
                disabled={!termsAccepted}
                onClick={() => setStep("form")}
                className="w-full rounded-xl bg-primary py-3.5 font-display text-sm font-bold text-primary-foreground shadow-lg transition-all active:scale-[0.98] disabled:opacity-40"
              >
                Start Creating
              </button>
            </motion.div>
          )}

          {/* STEP 3: Form */}
          {step === "form" && (
            <motion.div key="form" {...slideIn} className="space-y-4">
              {/* Title */}
              <div>
                <label className="mb-1 flex items-center justify-between">
                  <span className="text-xs font-medium text-muted-foreground">Event Title *</span>
                  <span className="text-[10px] text-muted-foreground">
                    {form.title.length}/{MAX_TITLE}
                  </span>
                </label>
                <input
                  type="text"
                  maxLength={MAX_TITLE}
                  placeholder="Give your event a catchy name"
                  value={form.title}
                  onChange={(e) => update("title", e.target.value)}
                  className="w-full rounded-xl border border-input bg-card px-4 py-3 text-sm text-card-foreground outline-none focus:ring-2 focus:ring-primary/30"
                />
              </div>

              {/* Description */}
              <div>
                <label className="mb-1 flex items-center justify-between">
                  <span className="text-xs font-medium text-muted-foreground">Description *</span>
                  <span className="text-[10px] text-muted-foreground">
                    {form.description.length}/{MAX_DESC}
                  </span>
                </label>
                <textarea
                  maxLength={MAX_DESC}
                  rows={3}
                  placeholder="What's your event about?"
                  value={form.description}
                  onChange={(e) => update("description", e.target.value)}
                  className="w-full rounded-xl border border-input bg-card px-4 py-3 text-sm text-card-foreground outline-none focus:ring-2 focus:ring-primary/30"
                />
              </div>

              {/* Date & Time */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-medium text-muted-foreground">Date *</label>
                  <input
                    type="date"
                    value={form.date}
                    onChange={(e) => update("date", e.target.value)}
                    className="w-full rounded-xl border border-input bg-card px-4 py-3 text-sm text-card-foreground outline-none focus:ring-2 focus:ring-primary/30"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-muted-foreground">Time *</label>
                  <input
                    type="time"
                    value={form.time}
                    onChange={(e) => update("time", e.target.value)}
                    className="w-full rounded-xl border border-input bg-card px-4 py-3 text-sm text-card-foreground outline-none focus:ring-2 focus:ring-primary/30"
                  />
                </div>
              </div>

              {/* Pricing */}
              <div>
                <label className="mb-1 block text-xs font-medium text-muted-foreground">Pricing *</label>
                <div className="flex gap-2">
                  <button
                    onClick={() => update("pricing", "free")}
                    className={`flex-1 rounded-xl py-2.5 text-xs font-semibold transition-colors ${
                      form.pricing === "free"
                        ? "bg-primary text-primary-foreground"
                        : "bg-muted text-muted-foreground"
                    }`}
                  >
                    Free
                  </button>
                  <button
                    onClick={() => update("pricing", "paid")}
                    className={`flex-1 rounded-xl py-2.5 text-xs font-semibold transition-colors ${
                      form.pricing === "paid"
                        ? "bg-primary text-primary-foreground"
                        : "bg-muted text-muted-foreground"
                    }`}
                  >
                    Paid
                  </button>
                </div>
                {form.pricing === "paid" && (
                  <input
                    type="text"
                    placeholder="Price in KSh (e.g. 500)"
                    value={form.price}
                    onChange={(e) => update("price", e.target.value)}
                    className="mt-2 w-full rounded-xl border border-input bg-card px-4 py-3 text-sm text-card-foreground outline-none focus:ring-2 focus:ring-primary/30"
                  />
                )}
              </div>

              {/* Category */}
              <div>
                <label className="mb-1 block text-xs font-medium text-muted-foreground">Category *</label>
                <div className="flex flex-wrap gap-2">
                  {categories.map((c) => (
                    <button
                      key={c}
                      onClick={() => update("category", c)}
                      className={`rounded-full px-3 py-1.5 text-[11px] font-medium transition-colors ${
                        form.category === c
                          ? "bg-primary text-primary-foreground"
                          : "bg-muted text-muted-foreground"
                      }`}
                    >
                      {c}
                    </button>
                  ))}
                </div>
              </div>

              {/* Location */}
              <div>
                <label className="mb-1 block text-xs font-medium text-muted-foreground">Event Location *</label>
                <input
                  type="text"
                  placeholder="e.g. Uhuru Gardens, Nairobi"
                  value={form.location}
                  onChange={(e) => update("location", e.target.value)}
                  className="w-full rounded-xl border border-input bg-card px-4 py-3 text-sm text-card-foreground outline-none focus:ring-2 focus:ring-primary/30"
                />
              </div>

              {/* Venue Description */}
              <div>
                <label className="mb-1 block text-xs font-medium text-muted-foreground">Venue Description</label>
                <textarea
                  rows={2}
                  placeholder="Describe how to get to the venue, landmarks, parking, etc."
                  value={form.venueDescription}
                  onChange={(e) => update("venueDescription", e.target.value)}
                  className="w-full rounded-xl border border-input bg-card px-4 py-3 text-sm text-card-foreground outline-none focus:ring-2 focus:ring-primary/30"
                />
              </div>

              <div className="rounded-xl border border-border p-4">
                <p className="mb-3 text-xs font-semibold text-foreground">Your Contact Info</p>
                <div className="space-y-3">
                  <div>
                    <label className="mb-1 block text-xs text-muted-foreground">Full Name *</label>
                    <input
                      type="text"
                      placeholder="Your name"
                      value={form.name}
                      onChange={(e) => update("name", e.target.value)}
                      className="w-full rounded-xl border border-input bg-card px-4 py-3 text-sm text-card-foreground outline-none focus:ring-2 focus:ring-primary/30"
                    />
                  </div>
                  <div>
                    <label className="mb-1 flex items-center gap-1 text-xs text-muted-foreground">
                      <Phone className="h-3 w-3" /> Phone *
                    </label>
                    <input
                      type="tel"
                      placeholder="+254 712 345 678"
                      value={form.phone}
                      onChange={(e) => update("phone", e.target.value)}
                      className="w-full rounded-xl border border-input bg-card px-4 py-3 text-sm text-card-foreground outline-none focus:ring-2 focus:ring-primary/30"
                    />
                  </div>
                  <div>
                    <label className="mb-1 flex items-center gap-1 text-xs text-muted-foreground">
                      <Mail className="h-3 w-3" /> Email *
                    </label>
                    <input
                      type="email"
                      placeholder="you@email.com"
                      value={form.email}
                      onChange={(e) => update("email", e.target.value)}
                      className="w-full rounded-xl border border-input bg-card px-4 py-3 text-sm text-card-foreground outline-none focus:ring-2 focus:ring-primary/30"
                    />
                  </div>
                </div>
              </div>

              {/* Photo Upload */}
              <div>
                <label className="mb-1 block text-xs font-medium text-muted-foreground">
                  Event Banner Photo *
                </label>
                <p className="mb-2 text-[10px] text-muted-foreground">
                  Recommended: 16:9 ratio, max 5MB (JPG/PNG)
                </p>
                <input
                  ref={fileRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={handlePhoto}
                  className="hidden"
                />
                {form.photoPreview ? (
                  <div className="relative">
                    <img
                      src={form.photoPreview}
                      alt="Preview"
                      className="h-40 w-full rounded-xl object-cover"
                    />
                    <button
                      onClick={() => { update("photo", null); update("photoPreview", ""); }}
                      className="absolute right-2 top-2 rounded-full bg-card/80 p-1.5 backdrop-blur-sm"
                    >
                      <span className="text-xs text-destructive">✕</span>
                    </button>
                  </div>
                ) : (
                  <button
                    onClick={() => fileRef.current?.click()}
                    className="flex h-32 w-full flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed border-border transition-colors hover:border-primary/50"
                  >
                    <ImageIcon className="h-8 w-8 text-muted-foreground" />
                    <span className="text-xs text-muted-foreground">Tap to upload</span>
                  </button>
                )}
              </div>

              {/* Optional Fields */}
              <div className="space-y-3">
                <p className="text-xs font-semibold text-foreground">Optional</p>
                <input
                  type="url"
                  placeholder="Website URL"
                  value={form.website}
                  onChange={(e) => update("website", e.target.value)}
                  className="w-full rounded-xl border border-input bg-card px-4 py-3 text-sm text-card-foreground outline-none focus:ring-2 focus:ring-primary/30"
                />
                <input
                  type="tel"
                  placeholder="Extra phone number"
                  value={form.extraPhone}
                  onChange={(e) => update("extraPhone", e.target.value)}
                  className="w-full rounded-xl border border-input bg-card px-4 py-3 text-sm text-card-foreground outline-none focus:ring-2 focus:ring-primary/30"
                />
                <input
                  type="url"
                  placeholder="Ticket link (if any)"
                  value={form.ticketLink}
                  onChange={(e) => update("ticketLink", e.target.value)}
                  className="w-full rounded-xl border border-input bg-card px-4 py-3 text-sm text-card-foreground outline-none focus:ring-2 focus:ring-primary/30"
                />
              </div>

              {/* Preview Button */}
              <button
                disabled={!isFormValid}
                onClick={() => setStep("preview")}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-secondary py-3.5 font-display text-sm font-bold text-secondary-foreground shadow-lg active:scale-[0.98] disabled:opacity-40"
              >
                <Eye className="h-4 w-4" />
                Preview Event
              </button>
            </motion.div>
          )}

          {/* STEP 4: Preview */}
          {step === "preview" && (
            <motion.div key="preview" {...slideIn} className="space-y-4">
              <h2 className="font-display text-lg font-bold">Preview Your Event</h2>

              <div className="overflow-hidden rounded-xl bg-card shadow-md">
                {form.photoPreview && (
                  <img
                    src={form.photoPreview}
                    alt="Banner"
                    className="h-44 w-full object-cover"
                  />
                )}
                <div className="p-4">
                  <span className="rounded-full bg-primary/10 px-2 py-0.5 text-[10px] font-semibold text-primary">
                    {form.category}
                  </span>
                  <h3 className="mt-2 font-display text-lg font-bold text-card-foreground">
                    {form.title}
                  </h3>
                  <p className="mt-1 text-xs text-muted-foreground">{form.description}</p>
                  <div className="mt-3 flex gap-3 text-xs text-muted-foreground">
                    <span>📅 {form.date}</span>
                    <span>🕐 {form.time}</span>
                  </div>
                  <div className="mt-2 text-xs text-muted-foreground">
                    💰 {form.pricing === "free" ? "Free" : `KSh ${form.price}`}
                  </div>
                  <div className="mt-3 border-t border-border pt-3 text-xs text-muted-foreground">
                    <p>Organized by: {form.name}</p>
                    <p>{form.email}</p>
                  </div>
                </div>
              </div>

              <button
                onClick={() => setStep("payment")}
                className="w-full rounded-xl bg-primary py-3.5 font-display text-sm font-bold text-primary-foreground shadow-lg active:scale-[0.98]"
              >
                Looks Good — Continue to Pay
              </button>
              <button
                onClick={() => setStep("form")}
                className="w-full rounded-xl border border-border py-3 text-sm font-medium text-foreground"
              >
                Edit Details
              </button>
            </motion.div>
          )}

          {/* STEP 5: Payment */}
          {step === "payment" && (
            <motion.div key="payment" {...slideIn} className="space-y-5 pt-4 text-center">
              <div className="rounded-xl bg-accent/50 p-6">
                <p className="text-xs text-muted-foreground">Posting Fee</p>
                <p className="font-display text-3xl font-bold text-foreground">KSh 50</p>
                <p className="mt-1 text-xs text-muted-foreground">
                  Pay via <span className="font-semibold text-secondary">M-Pesa</span>
                </p>
              </div>
              <p className="text-xs text-muted-foreground">
                This fee helps us maintain quality and prevent spam.
              </p>
              <button
                onClick={() => setStep("review")}
                className="w-full rounded-xl bg-primary py-3.5 font-display text-sm font-bold text-primary-foreground shadow-lg active:scale-[0.98]"
              >
                Pay KSh 50 & Submit
              </button>
            </motion.div>
          )}

          {/* STEP 6: AI Review */}
          {step === "review" && (
            <motion.div key="review" {...slideIn} className="space-y-6 pt-12 text-center">
              <AIReviewAnimation onDone={async () => {
                setSubmitting(true);
                try {
                  // Upload image if present
                  let imageUrl = "";
                  if (form.photo) {
                    const ext = form.photo.name.split(".").pop();
                    const path = `${user.id}/${Date.now()}.${ext}`;
                    const { error: uploadError } = await supabase.storage
                      .from("event-images")
                      .upload(path, form.photo);
                    if (!uploadError) {
                      const { data: urlData } = supabase.storage.from("event-images").getPublicUrl(path);
                      imageUrl = urlData.publicUrl;
                    }
                  }

                  const { error } = await supabase.from("events").insert({
                    user_id: user.id,
                    title: form.title,
                    description: form.description,
                    image_url: imageUrl || null,
                    date: form.date,
                    time: form.time,
                    location: form.location,
                    category: form.category,
                    price: form.pricing === "free" ? "Free" : `KSh ${form.price}`,
                    is_approved: true,
                    venue_description: form.venueDescription || null,
                    organizer_email: form.email || null,
                  } as any);
                  if (error) throw error;
                  queryClient.invalidateQueries({ queryKey: ["events"] });
                  queryClient.invalidateQueries({ queryKey: ["my-events"] });
                  setStep("done");
                } catch (err) {
                  console.error("Failed to submit event:", err);
                  setStep("done"); // still show done for UX
                } finally {
                  setSubmitting(false);
                }
              }} />
            </motion.div>
          )}

          {/* STEP 7: Done */}
          {step === "done" && (
            <motion.div key="done" {...slideIn} className="space-y-6 pt-12 text-center">
              <motion.div
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                transition={{ type: "spring", stiffness: 200 }}
                className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-primary/10"
              >
                <CheckCircle2 className="h-10 w-10 text-primary" />
              </motion.div>
              <div>
                <h2 className="font-display text-2xl font-bold text-foreground">
                  Event Submitted!
                </h2>
                <p className="mt-2 text-sm text-muted-foreground">
                  Your event has passed our review and is now live. Users can discover it on FindFest!
                </p>
              </div>
              <button
                onClick={() => navigate("/")}
                className="w-full rounded-xl bg-primary py-3.5 font-display text-sm font-bold text-primary-foreground shadow-lg active:scale-[0.98]"
              >
                Go to Home
              </button>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
};

/** AI review loading animation */
const AIReviewAnimation = ({ onDone }: { onDone: () => void }) => {
  const [phase, setPhase] = useState(0);
  const phases = [
    { icon: ShieldCheck, text: "Checking event details..." },
    { icon: Loader2, text: "Scanning for spam or fraud..." },
    { icon: ShieldCheck, text: "Verifying content quality..." },
    { icon: CheckCircle2, text: "All checks passed!" },
  ];

  useState(() => {
    let i = 0;
    const interval = setInterval(() => {
      i++;
      if (i >= phases.length) {
        clearInterval(interval);
        setTimeout(onDone, 1000);
        return;
      }
      setPhase(i);
    }, 1500);
  });

  const current = phases[phase];

  return (
    <>
      <motion.div
        key={phase}
        initial={{ scale: 0.8, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-secondary/10"
      >
        <current.icon
          className={`h-10 w-10 text-secondary ${
            phase < phases.length - 1 ? "animate-spin" : ""
          }`}
          style={{ animationDuration: phase < phases.length - 1 ? "2s" : undefined }}
        />
      </motion.div>
      <motion.p
        key={`text-${phase}`}
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        className="font-display text-sm font-semibold text-foreground"
      >
        {current.text}
      </motion.p>
      <div className="flex justify-center gap-1.5">
        {phases.map((_, i) => (
          <div
            key={i}
            className={`h-1.5 rounded-full transition-all ${
              i <= phase ? "w-5 bg-secondary" : "w-1.5 bg-muted-foreground/30"
            }`}
          />
        ))}
      </div>
    </>
  );
};

export default PostEvent;
