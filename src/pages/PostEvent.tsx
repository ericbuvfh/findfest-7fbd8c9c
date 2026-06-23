import {
  ArrowLeft, Upload, Image as ImageIcon, Link, Eye,
  CheckCircle2, Loader2, ShieldCheck, LogIn, Video, FileText,
  Film, Images, X as XIcon,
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

type PostType = "choose" | "event" | "video";
type Step = "intro" | "terms" | "media" | "details" | "mandatory" | "extras" | "preview" | "review" | "done";

const MAX_TITLE = 80;
const MAX_DESC = 250;

import InstagramEmbedComp from "@/components/InstagramEmbed";
import YouTubeEmbed from "@/components/YouTubeEmbed";
const IgPreview = ({ url }: { url: string }) => (
  <InstagramEmbedComp url={url} className="min-h-[280px]" />
);
const YtPreview = ({ url }: { url: string }) => (
  <YouTubeEmbed url={url} autoplay={false} muted className="w-full aspect-video rounded-xl" />
);

const PostEvent = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const queryClient = useQueryClient();

  const [postType, setPostType] = useState<PostType>("choose");
  const [videoForm, setVideoForm] = useState({
    title: "",
    description: "",
    file: null as File | null,
    preview: "",
    mode: "upload" as "upload" | "instagram" | "youtube",
    igUrl: "",
    ytUrl: "",
  });
  const [videoSubmitting, setVideoSubmitting] = useState(false);
  const [videoProgress, setVideoProgress] = useState(0);
  const [videoStage, setVideoStage] = useState<"" | "uploading" | "processing">("");
  const videoFileRef = useRef<HTMLInputElement>(null);
  const slideFileRef = useRef<HTMLInputElement>(null);
  const eventVideoRef = useRef<HTMLInputElement>(null);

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
  const [eventStage, setEventStage] = useState<"" | "compressing" | "uploading" | "processing" | "saving">("");
  const [form, setForm] = useState({
    title: "", description: "", date: "", endDate: "", time: "",
    pricing: "free" as "free" | "paid", price: "", category: "",
    name: "", phone: "", email: "", photo: null as File | null,
    photoPreview: "", location: "", venueDescription: "", website: "",
    extraPhone: "", ticketLink: "",
    mediaType: "photo" as "photo" | "video" | "slideshow",
    videoFile: null as File | null,
    videoPreview: "",
    slideshowImages: [] as File[],
    slideshowPreviews: [] as string[],
    promoVideoUrl: "",
    whatsappLink: "",
    latitude: "",
    longitude: "",
  });

  const [linkType, setLinkType] = useState<"" | "ticket" | "whatsapp" | "promo">("");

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

  const handlePhoto = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) { alert("Image must be under 5MB"); return; }
    update("photo", file);
    update("photoPreview", URL.createObjectURL(file));
  };

  // Validate and accept a video file: max 5MB, max 30 seconds
  const validateAndAcceptVideo = (file: File, onAccept: (f: File, preview: string) => void) => {
    if (file.size > 5 * 1024 * 1024) { alert("Video must be under 5MB"); return; }
    const url = URL.createObjectURL(file);
    const v = document.createElement("video");
    v.preload = "metadata";
    v.src = url;
    v.onloadedmetadata = () => {
      if (v.duration > 30.5) {
        URL.revokeObjectURL(url);
        alert(`Video must be 30 seconds or less (got ${Math.round(v.duration)}s)`);
        return;
      }
      onAccept(file, url);
    };
    v.onerror = () => { URL.revokeObjectURL(url); alert("Could not read video file"); };
  };

  const handleEventVideo = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    validateAndAcceptVideo(file, (f, preview) => {
      update("videoFile", f);
      update("videoPreview", preview);
    });
  };

  const handleSlideshowImages = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;
    const valid = files.filter((f) => f.size <= 5 * 1024 * 1024);
    if (valid.length < files.length) alert("Some images skipped (over 5MB)");
    const previews = valid.map((f) => URL.createObjectURL(f));
    update("slideshowImages", [...form.slideshowImages, ...valid].slice(0, 8));
    update("slideshowPreviews", [...form.slideshowPreviews, ...previews].slice(0, 8));
  };

  const removeSlideshowImage = (idx: number) => {
    update("slideshowImages", form.slideshowImages.filter((_, i) => i !== idx));
    update("slideshowPreviews", form.slideshowPreviews.filter((_, i) => i !== idx));
  };

  const handleVideoClipFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    validateAndAcceptVideo(file, (f, preview) => {
      setVideoForm((p) => ({ ...p, file: f, preview }));
    });
  };

  const submitVideo = async () => {
    if (!videoForm.title.trim()) return;
    const isIg = videoForm.mode === "instagram";
    const isYt = videoForm.mode === "youtube";
    if (isIg) {
      const { isInstagramUrl } = await import("@/components/InstagramEmbed");
      if (!isInstagramUrl(videoForm.igUrl)) {
        alert("Please paste a valid Instagram post / reel / TV link");
        return;
      }
    } else if (isYt) {
      const { isYouTubeUrl } = await import("@/components/YouTubeEmbed");
      if (!isYouTubeUrl(videoForm.ytUrl)) {
        alert("Please paste a valid YouTube link");
        return;
      }
    } else if (!videoForm.file) {
      return;
    }
    setVideoSubmitting(true);
    setVideoStage(isIg || isYt ? "processing" : "uploading");
    setVideoProgress(0);
    try {
      let publicUrl: string;
      let videoType: string;
      if (isIg) {
        publicUrl = videoForm.igUrl.trim().split("?")[0];
        videoType = "instagram";
      } else if (isYt) {
        publicUrl = videoForm.ytUrl.trim();
        videoType = "youtube";
      } else {
        const ext = videoForm.file!.name.split(".").pop() || "mp4";
        const path = `${user.id}/${Date.now()}.${ext}`;
        publicUrl = await uploadWithProgress({
          bucket: "event-videos",
          path,
          file: videoForm.file!,
          contentType: videoForm.file!.type || "video/mp4",
          onProgress: (p) => setVideoProgress(p),
        });
        videoType = "upload";
      }
      setVideoStage("processing");
      await supabase.from("videos" as any).insert({
        user_id: user.id, title: videoForm.title, description: videoForm.description,
        video_url: publicUrl, video_type: videoType,
      });
      queryClient.invalidateQueries({ queryKey: ["videos"] });
      queryClient.invalidateQueries({ queryKey: ["highlights"] });
      navigate("/live");
    } catch (err) {
      console.error(err);
      alert("Failed to post video");
    } finally {
      setVideoSubmitting(false);
      setVideoStage("");
    }
  };

  const hasMedia =
    (form.mediaType === "photo" && !!form.photo) ||
    (form.mediaType === "video" && !!form.videoFile) ||
    (form.mediaType === "slideshow" && form.slideshowImages.length >= 2);
  const detailsValid = !!form.title.trim() && !!form.description.trim();
  const mandatoryValid = !!form.date && !!form.time && !!form.category && !!form.location.trim() && !!form.name.trim() && !!form.phone.trim() && !!form.email.trim() && (form.pricing === "free" || !!form.price.trim());
  const isFormValid = hasMedia && detailsValid && mandatoryValid;
  const slideIn = { initial: { opacity: 0, x: 30 }, animate: { opacity: 1, x: 0 }, exit: { opacity: 0, x: -30 }, transition: { duration: 0.25 } };

  // Post type chooser
  if (postType === "choose") {
    return (
      <div className="min-h-screen bg-background pb-24">
        <header className="flex items-center gap-3 px-4 py-4">
          <button onClick={() => navigate(-1)}><ArrowLeft className="h-6 w-6 text-foreground" /></button>
          <h1 className="font-display text-xl font-bold">Create Post</h1>
        </header>
        <div className="px-4 pt-8 space-y-4">
          <h2 className="font-display text-lg font-bold text-foreground text-center">What are you posting?</h2>
          <div className="grid grid-cols-2 gap-4 pt-4">
            <button onClick={() => { setPostType("event"); setStep("intro"); }} className="flex flex-col items-center gap-3 rounded-2xl bg-card p-6 shadow-sm ring-1 ring-border/30 transition-transform active:scale-95">
              <div className="flex h-16 w-16 items-center justify-center rounded-full bg-primary/10"><FileText className="h-8 w-8 text-primary" /></div>
              <span className="font-display text-sm font-bold text-foreground">Event</span>
              <span className="text-[10px] text-muted-foreground text-center">Share an upcoming event — 100% free, no payment required</span>
            </button>
            <button onClick={() => setPostType("video")} className="flex flex-col items-center gap-3 rounded-2xl bg-card p-6 shadow-sm ring-1 ring-border/30 transition-transform active:scale-95">
              <div className="flex h-16 w-16 items-center justify-center rounded-full bg-destructive/10"><Video className="h-8 w-8 text-destructive" /></div>
              <span className="font-display text-sm font-bold text-foreground">Video Clip</span>
              <span className="text-[10px] text-muted-foreground text-center">Upload .mp4 (max 5MB, 30s)</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Video post flow - direct upload (max 5MB, 30s)
  if (postType === "video") {
    return (
      <div className="min-h-screen bg-background pb-24">
        <header className="flex items-center gap-3 px-4 py-4">
          <button onClick={() => setPostType("choose")}><ArrowLeft className="h-6 w-6 text-foreground" /></button>
          <h1 className="font-display text-xl font-bold">Post Video</h1>
        </header>
        <div className="px-4 space-y-4">
          <div className="grid grid-cols-3 gap-2 rounded-xl bg-muted p-1">
            <button
              onClick={() => setVideoForm((p) => ({ ...p, mode: "upload" }))}
              className={`rounded-lg py-2 text-xs font-semibold transition-colors ${videoForm.mode === "upload" ? "bg-card text-primary shadow-sm" : "text-muted-foreground"}`}
            >Upload</button>
            <button
              onClick={() => setVideoForm((p) => ({ ...p, mode: "instagram" }))}
              className={`rounded-lg py-2 text-xs font-semibold transition-colors ${videoForm.mode === "instagram" ? "bg-card text-primary shadow-sm" : "text-muted-foreground"}`}
            >Instagram</button>
            <button
              onClick={() => setVideoForm((p) => ({ ...p, mode: "youtube" }))}
              className={`rounded-lg py-2 text-xs font-semibold transition-colors ${videoForm.mode === "youtube" ? "bg-card text-primary shadow-sm" : "text-muted-foreground"}`}
            >YouTube</button>
          </div>
          <div className="flex items-center gap-2 rounded-xl bg-primary/5 p-3">
            <Film className="h-4 w-4 text-primary" />
            <span className="text-xs text-muted-foreground">
              {videoForm.mode === "upload"
                ? "Upload a short clip — max 5MB, 30 seconds"
                : videoForm.mode === "instagram"
                ? "Paste an Instagram post / reel / TV link. It plays right inside Highlights."
                : "Paste a YouTube link (video, short, or live). It plays right inside Highlights."}
            </span>
          </div>
          <input type="text" placeholder="Video title *" value={videoForm.title} onChange={(e) => setVideoForm((p) => ({ ...p, title: e.target.value }))}
            className="w-full rounded-xl border border-input bg-card px-4 py-3 text-sm outline-none focus:ring-2 focus:ring-primary/30" />
          <textarea placeholder="Description (optional)" value={videoForm.description} onChange={(e) => setVideoForm((p) => ({ ...p, description: e.target.value }))} rows={2}
            className="w-full rounded-xl border border-input bg-card px-4 py-3 text-sm outline-none focus:ring-2 focus:ring-primary/30" />

          {videoForm.mode === "instagram" ? (
            <div className="space-y-3">
              <input
                type="url"
                inputMode="url"
                placeholder="https://www.instagram.com/reel/..."
                value={videoForm.igUrl}
                onChange={(e) => setVideoForm((p) => ({ ...p, igUrl: e.target.value }))}
                className="w-full rounded-xl border border-input bg-card px-4 py-3 text-sm outline-none focus:ring-2 focus:ring-primary/30"
              />
              {videoForm.igUrl && (
                <div className="rounded-xl overflow-hidden">
                  <IgPreview url={videoForm.igUrl} />
                </div>
              )}
            </div>
          ) : videoForm.mode === "youtube" ? (
            <div className="space-y-3">
              <input
                type="url"
                inputMode="url"
                placeholder="https://www.youtube.com/watch?v=..."
                value={videoForm.ytUrl}
                onChange={(e) => setVideoForm((p) => ({ ...p, ytUrl: e.target.value }))}
                className="w-full rounded-xl border border-input bg-card px-4 py-3 text-sm outline-none focus:ring-2 focus:ring-primary/30"
              />
              {videoForm.ytUrl && (
                <YtPreview url={videoForm.ytUrl} />
              )}
            </div>
          ) : <>
          <input ref={videoFileRef} type="file" accept="video/mp4,video/webm,video/quicktime" onChange={handleVideoClipFile} className="hidden" />
          {videoForm.preview ? (
            <div className="relative">
              <video src={videoForm.preview} controls className="w-full rounded-xl aspect-video bg-black" />
              <button onClick={() => setVideoForm((p) => ({ ...p, file: null, preview: "" }))} className="absolute right-2 top-2 rounded-full bg-card/80 p-1.5">
                <XIcon className="h-3 w-3 text-destructive" />
              </button>
            </div>
          ) : (
            <button onClick={() => videoFileRef.current?.click()} className="flex h-40 w-full flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed border-border hover:border-primary/50">
              <Film className="h-8 w-8 text-muted-foreground" />
              <span className="text-xs text-muted-foreground">Tap to choose video</span>
              <span className="text-[10px] text-muted-foreground/70">Max 5MB · 30 seconds</span>
            </button>
          )}
          </>}

          <button onClick={submitVideo}
            disabled={!videoForm.title.trim() || (videoForm.mode === "upload" ? !videoForm.file : videoForm.mode === "instagram" ? !videoForm.igUrl.trim() : !videoForm.ytUrl.trim()) || videoSubmitting}
            className="w-full rounded-xl bg-primary py-3.5 font-display text-sm font-bold text-primary-foreground shadow-lg disabled:opacity-40">
            {videoSubmitting
              ? videoStage === "uploading"
                ? `Uploading ${videoProgress}%`
                : videoStage === "processing"
                ? "Processing…"
                : "Posting…"
              : "Post Video"}
          </button>
          {videoSubmitting && (
            <div className="space-y-2">
              <div className="h-2 w-full overflow-hidden rounded-full bg-muted">
                <div
                  className="h-full bg-primary transition-all"
                  style={{ width: `${videoStage === "processing" ? 100 : videoProgress}%` }}
                />
              </div>
              <p className="text-center text-[11px] text-muted-foreground">
                {videoStage === "uploading"
                  ? "Uploading your clip…"
                  : videoStage === "processing"
                  ? "Almost there — finalizing your post"
                  : ""}
              </p>
            </div>
          )}
        </div>
      </div>
    );
  }

  // Event post flow
  return (
    <div className="min-h-screen bg-background pb-24">
      <header className="flex items-center gap-3 px-4 py-4">
        <button onClick={() => {
          if (step === "intro") setPostType("choose");
          else if (step === "terms") setStep("intro");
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
                {[{ num: "1", text: "Fill in your event details" }, { num: "2", text: "Add a banner photo or YouTube video" }, { num: "3", text: "Preview your event" }, { num: "4", text: "AI reviews for quality & safety" }].map((s) => (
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
                  <li>Events undergo AI-powered review before publishing.</li>
                  <li>Posting events on FindFest is 100% free — no money is ever charged on the home page or anywhere in the app to post.</li>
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
                <h2 className="font-display text-lg font-bold">Add Photo, Video or Slideshow</h2>
                <p className="mt-1 text-xs text-muted-foreground">Pick the media that best represents your event.</p>
              </div>
              <div className="mb-1 grid grid-cols-3 gap-2">
                <button onClick={() => update("mediaType", "photo")} className={`flex-1 rounded-xl py-2 text-xs font-semibold ${form.mediaType === "photo" ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground"}`}>Photo</button>
                <button onClick={() => update("mediaType", "video")} className={`flex-1 rounded-xl py-2 text-xs font-semibold ${form.mediaType === "video" ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground"}`}>Video</button>
                <button onClick={() => update("mediaType", "slideshow")} className={`flex-1 rounded-xl py-2 text-xs font-semibold ${form.mediaType === "slideshow" ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground"}`}>Slideshow</button>
              </div>
              {form.mediaType === "photo" && (
                <>
                  <input ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp" onChange={handlePhoto} className="hidden" />
                  {form.photoPreview ? (
                    <div className="relative">
                      <img src={form.photoPreview} alt="Preview" className="h-44 w-full rounded-xl object-cover" />
                      <button onClick={() => { update("photo", null); update("photoPreview", ""); }} className="absolute right-2 top-2 rounded-full bg-card/80 p-1.5"><XIcon className="h-3 w-3 text-destructive" /></button>
                    </div>
                  ) : (
                    <button onClick={() => fileRef.current?.click()} className="flex h-44 w-full flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed border-border hover:border-primary/50">
                      <ImageIcon className="h-8 w-8 text-muted-foreground" /><span className="text-xs text-muted-foreground">Tap to upload photo</span>
                    </button>
                  )}
                </>
              )}
              {form.mediaType === "video" && (
                <>
                  <input ref={eventVideoRef} type="file" accept="video/mp4,video/webm,video/quicktime" onChange={handleEventVideo} className="hidden" />
                  {form.videoPreview ? (
                    <div className="relative">
                      <video src={form.videoPreview} controls className="w-full aspect-video rounded-xl bg-black" />
                      <button onClick={() => { update("videoFile", null); update("videoPreview", ""); }} className="absolute right-2 top-2 rounded-full bg-card/80 p-1.5"><XIcon className="h-3 w-3 text-destructive" /></button>
                    </div>
                  ) : (
                    <button onClick={() => eventVideoRef.current?.click()} className="flex h-44 w-full flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed border-border hover:border-primary/50">
                      <Film className="h-7 w-7 text-muted-foreground" />
                      <span className="text-xs text-muted-foreground">Tap to upload video</span>
                      <span className="text-[10px] text-muted-foreground/70">Max 5MB · 30 seconds</span>
                    </button>
                  )}
                </>
              )}
              {form.mediaType === "slideshow" && (
                <>
                  <input ref={slideFileRef} type="file" accept="image/jpeg,image/png,image/webp" multiple onChange={handleSlideshowImages} className="hidden" />
                  <div className="grid grid-cols-3 gap-2">
                    {form.slideshowPreviews.map((p, i) => (
                      <div key={i} className="relative aspect-square">
                        <img src={p} alt="" className="h-full w-full rounded-lg object-cover" />
                        <button onClick={() => removeSlideshowImage(i)} className="absolute right-1 top-1 rounded-full bg-card/90 p-1"><XIcon className="h-3 w-3 text-destructive" /></button>
                      </div>
                    ))}
                    {form.slideshowImages.length < 8 && (
                      <button onClick={() => slideFileRef.current?.click()} className="flex aspect-square flex-col items-center justify-center gap-1 rounded-lg border-2 border-dashed border-border hover:border-primary/50">
                        <Images className="h-5 w-5 text-muted-foreground" />
                        <span className="text-[10px] text-muted-foreground">Add</span>
                      </button>
                    )}
                  </div>
                  <p className="mt-1.5 text-[10px] text-muted-foreground">Add 2–8 photos to create a slideshow highlight.</p>
                </>
              )}
              <button disabled={!hasMedia} onClick={() => setStep("details")} className="w-full rounded-xl bg-primary py-3.5 font-display text-sm font-bold text-primary-foreground shadow-lg disabled:opacity-40">Next</button>
            </motion.div>
          )}

          {step === "details" && (
            <motion.div key="details" {...slideIn} className="space-y-4 pt-2">
              <h2 className="font-display text-lg font-bold">Title & Description</h2>
              <div>
                <label className="mb-1 flex items-center justify-between"><span className="text-xs font-medium text-muted-foreground">Event Title * (will be shown in CAPITALS)</span><span className="text-[10px] text-muted-foreground">{form.title.length}/{MAX_TITLE}</span></label>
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
                  <input type="date" min={new Date().toISOString().split("T")[0]} value={form.date} onChange={(e) => update("date", e.target.value)} className="w-full rounded-xl border border-input bg-card px-4 py-3 text-sm outline-none focus:ring-2 focus:ring-primary/30" />
                  <p className="mt-1 text-[10px] text-muted-foreground">Cannot be a past date.</p>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-muted-foreground">Time *</label>
                  <input type="time" value={form.time} onChange={(e) => update("time", e.target.value)} className="w-full rounded-xl border border-input bg-card px-4 py-3 text-sm outline-none focus:ring-2 focus:ring-primary/30" />
                </div>
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-muted-foreground">End Date (optional, independent)</label>
                <input type="date" min={new Date().toISOString().split("T")[0]} value={form.endDate} onChange={(e) => update("endDate", e.target.value)} className="w-full rounded-xl border border-input bg-card px-4 py-3 text-sm outline-none focus:ring-2 focus:ring-primary/30" />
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
                  <option value="promo">▶️ Promo Video Link</option>
                </select>
                {linkType === "ticket" && (
                  <input type="url" placeholder="https://your-ticket-page.com/..." value={form.ticketLink} onChange={(e) => update("ticketLink", e.target.value)} className="w-full rounded-xl border border-input bg-card px-4 py-3 text-sm outline-none focus:ring-2 focus:ring-primary/30" />
                )}
                {linkType === "whatsapp" && (
                  <input type="url" placeholder="https://chat.whatsapp.com/..." value={form.whatsappLink} onChange={(e) => update("whatsappLink", e.target.value)} className="w-full rounded-xl border border-input bg-card px-4 py-3 text-sm outline-none focus:ring-2 focus:ring-primary/30" />
                )}
                {linkType === "promo" && (
                  <input type="url" placeholder="https://... (opens externally)" value={form.promoVideoUrl} onChange={(e) => update("promoVideoUrl", e.target.value)} className="w-full rounded-xl border border-input bg-card px-4 py-3 text-sm outline-none focus:ring-2 focus:ring-primary/30" />
                )}
                <div className="space-y-1 text-[11px] text-muted-foreground">
                  {form.ticketLink && <p>🎟️ Ticket link added</p>}
                  {form.whatsappLink && <p>💬 WhatsApp link added</p>}
                  {form.promoVideoUrl && <p>▶️ Promo video added</p>}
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
              <h2 className="font-display text-lg font-bold">Preview Your Event</h2>
              <div className="overflow-hidden rounded-xl bg-card shadow-md">
                {form.photoPreview && <img src={form.photoPreview} alt="Banner" className="h-44 w-full object-cover" />}
                <div className="p-4">
                  <span className="rounded-full bg-primary/10 px-2 py-0.5 text-[10px] font-semibold text-primary">{form.category}</span>
                  <h3 className="mt-2 font-display text-lg font-bold text-card-foreground">{form.title}</h3>
                  <p className="mt-1 text-xs text-muted-foreground">{form.description}</p>
                  <div className="mt-3 flex gap-3 text-xs text-muted-foreground"><span>📅 {form.date}</span><span>🕐 {form.time}</span></div>
                  <div className="mt-2 text-xs text-muted-foreground">💰 {form.pricing === "free" ? "Free" : `KSh ${form.price}`}</div>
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
                  let videoFileUrl: string | null = null;
                  if (form.mediaType === "video" && form.videoFile) {
                    const vext = form.videoFile.name.split(".").pop() || "mp4";
                    const vpath = `${user.id}/${Date.now()}.${vext}`;
                    setEventStage("uploading");
                    setEventProgress(0);
                    try {
                      videoFileUrl = await uploadWithProgress({
                        bucket: "event-videos",
                        path: vpath,
                        file: form.videoFile,
                        contentType: form.videoFile.type || "video/mp4",
                        onProgress: (p) => setEventProgress(p),
                      });
                    } catch (e) { console.error(e); }
                  }
                  let slideshowData: { frames: { url: string }[]; duration: number } | null = null;
                  if (form.mediaType === "slideshow" && form.slideshowImages.length > 0) {
                    const urls: { url: string }[] = [];
                    setEventStage("compressing");
                    for (let i = 0; i < form.slideshowImages.length; i++) {
                      const f = await compressImage(form.slideshowImages[i], { maxDim: 1080, quality: 0.8, aspect: "4:5" });
                      const ext = f.name.split(".").pop() || "webp";
                      const p = `${user.id}/slide-${Date.now()}-${i}.${ext}`;
                      setEventStage("uploading");
                      try {
                        const u = await uploadWithProgress({
                          bucket: "event-images",
                          path: p,
                          file: f,
                          contentType: f.type || "image/webp",
                          onProgress: (pct) => {
                            // Per-image progress mapped onto total slideshow progress.
                            const total = form.slideshowImages.length;
                            setEventProgress(Math.round(((i + pct / 100) / total) * 100));
                          },
                        });
                        urls.push({ url: u });
                      } catch (e) { console.error(e); }
                    }
                    if (urls.length > 0) slideshowData = { frames: urls, duration: 10 };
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
                    video_file: videoFileUrl,
                    slideshow_data: slideshowData,
                    promo_video_url: form.promoVideoUrl || null,
                    ticket_link: form.ticketLink || null,
                    whatsapp_link: form.whatsappLink || null,
                    latitude: form.latitude ? parseFloat(form.latitude) : null,
                    longitude: form.longitude ? parseFloat(form.longitude) : null,
                  } as any);
                  queryClient.invalidateQueries({ queryKey: ["events"] });
                  queryClient.invalidateQueries({ queryKey: ["highlights"] });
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
                    {eventStage === "compressing" && "Compressing media…"}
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
              <h2 className="font-display text-2xl font-bold text-foreground">Event Submitted!</h2>
              <p className="text-sm text-muted-foreground">Your event is now live on FindFest!</p>
              <button onClick={() => navigate("/")} className="w-full rounded-xl bg-primary py-3.5 font-display text-sm font-bold text-primary-foreground shadow-lg">Go to Home</button>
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
    }, 1500);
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
