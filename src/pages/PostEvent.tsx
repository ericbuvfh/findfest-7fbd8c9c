import {
  ArrowLeft, Image as ImageIcon, Loader2, RotateCcw,
  Sparkles, Wand2, X as XIcon,
} from "lucide-react";
import { useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { categories } from "@/data/events";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { useQueryClient } from "@tanstack/react-query";
import { compressImage } from "@/lib/compress";
import { uploadWithProgress } from "@/lib/uploadWithProgress";
import { Button } from "@/components/ui/button";
import SoundPicker from "@/components/SoundPicker";
import type { DeezerTrack } from "@/lib/deezer";
import { toEmbed } from "@/lib/deezer";
import { Music2, Video } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

const MAX_TITLE = 80;
const MAX_DESC = 250;
const TERMS_KEY = "findfest_terms_accepted_v1";

const fitToPostFrame = (file: File): Promise<{ file: File; preview: string }> =>
  new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      const width = 1080;
      const height = 1350;
      const canvas = document.createElement("canvas");
      canvas.width = width;
      canvas.height = height;
      const context = canvas.getContext("2d");
      if (!context) {
        URL.revokeObjectURL(url);
        reject(new Error("Image processing is unavailable"));
        return;
      }
      const cover = Math.max(width / img.width, height / img.height);
      context.filter = "blur(24px)";
      context.drawImage(img, (width - img.width * cover) / 2, (height - img.height * cover) / 2, img.width * cover, img.height * cover);
      context.filter = "none";
      const contain = Math.min(width / img.width, height / img.height);
      const fittedWidth = img.width * contain;
      const fittedHeight = img.height * contain;
      context.drawImage(img, (width - fittedWidth) / 2, (height - fittedHeight) / 2, fittedWidth, fittedHeight);
      URL.revokeObjectURL(url);
      canvas.toBlob((blob) => {
        if (!blob) {
          reject(new Error("Could not prepare this image"));
          return;
        }
        const fitted = new File([blob], `poster-${Date.now()}.webp`, { type: "image/webp" });
        resolve({ file: fitted, preview: URL.createObjectURL(fitted) });
      }, "image/webp", 0.9);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("This image could not be opened"));
    };
    img.src = url;
  });

const fileToDataUrl = (file: File): Promise<string> =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error("Could not read this image"));
    reader.readAsDataURL(file);
  });

const PostEvent = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const fileRef = useRef<HTMLInputElement>(null);
  const today = new Date().toISOString().split("T")[0];
  const [termsAccepted, setTermsAccepted] = useState(
    typeof window !== "undefined" && localStorage.getItem(TERMS_KEY) === "1",
  );
  const [submitting, setSubmitting] = useState(false);
  const [scanning, setScanning] = useState(false);
  const [editingCaption, setEditingCaption] = useState(false);
  const [progress, setProgress] = useState(0);
  const [stage, setStage] = useState("");
  const [form, setForm] = useState({
    title: "",
    description: "",
    date: "",
    endDate: "",
    time: "",
    location: "",
    category: "",
    pricing: "free" as "free" | "paid",
    price: "",
    ticketLink: "",
    photo: null as File | null,
    photoPreview: "",
    privacy: "public" as "public" | "followers",
    videoUrl: "",
  });
  const [sound, setSound] = useState<DeezerTrack | null>(null);
  const [soundOpen, setSoundOpen] = useState(false);
  const [showVideo, setShowVideo] = useState(false);

  const update = <K extends keyof typeof form>(key: K, value: (typeof form)[K]) => {
    setForm((current) => ({ ...current, [key]: value }));
  };

  const scanPoster = async (file: File) => {
    setScanning(true);
    try {
      const small = await compressImage(file, { maxDim: 1024, quality: 0.8 });
      const image = await fileToDataUrl(small);
      const { data, error } = await supabase.functions.invoke("scan-poster", { body: { image } });
      if (error) throw error;
      const fields = (data as { fields?: Record<string, unknown> } | null)?.fields ?? {};
      const clean = (value: unknown) => typeof value === "string" ? value.trim() : "";
      const foundDate = clean(fields.date);
      const foundEndDate = clean(fields.endDate);
      const foundCategory = clean(fields.category);
      const foundPricing = clean(fields.pricing).toLowerCase() === "paid" ? "paid" : "free";
      setForm((current) => ({
        ...current,
        title: clean(fields.title).toUpperCase().slice(0, MAX_TITLE) || current.title,
        description: clean(fields.description).slice(0, MAX_DESC) || current.description,
        date: foundDate && foundDate >= today ? foundDate : current.date,
        endDate: foundEndDate && foundEndDate >= today ? foundEndDate : current.endDate,
        time: clean(fields.time) || current.time,
        location: clean(fields.location) || current.location,
        category: categories.includes(foundCategory) ? foundCategory : current.category,
        pricing: foundPricing,
        price: foundPricing === "paid" ? clean(fields.price) || current.price : "",
        ticketLink: clean(fields.ticketLink) || current.ticketLink,
      }));
      toast({ title: "Poster details added", description: "Review the caption and event details before publishing." });
    } catch (error) {
      console.error(error);
      toast({ title: "Poster scan failed", description: "You can still enter the details manually.", variant: "destructive" });
    } finally {
      setScanning(false);
    }
  };

  const handlePhoto = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    if (file.size > 10 * 1024 * 1024) {
      toast({ title: "Image too large", description: "Choose an image under 10MB.", variant: "destructive" });
      return;
    }
    try {
      const fitted = await fitToPostFrame(file);
      setForm((current) => ({ ...current, photo: fitted.file, photoPreview: fitted.preview }));
      await scanPoster(fitted.file);
    } catch {
      const preview = URL.createObjectURL(file);
      setForm((current) => ({ ...current, photo: file, photoPreview: preview }));
      await scanPoster(file);
    }
  };

  const editCaptionWithAI = async () => {
    if (!form.description.trim()) {
      toast({ title: "Write a caption first", description: "AI needs a draft caption to improve." });
      return;
    }
    setEditingCaption(true);
    try {
      const { data, error } = await supabase.functions.invoke("edit-event-caption", {
        body: { caption: form.description, title: form.title },
      });
      if (error) {
        const details = await error.context?.json().catch(() => null);
        throw new Error(details?.error || error.message);
      }
      const caption = (data as { caption?: string } | null)?.caption?.trim();
      if (!caption) throw new Error("AI returned an empty caption");
      update("description", caption.slice(0, MAX_DESC));
      toast({ title: "Caption improved" });
    } catch (error) {
      toast({
        title: "Could not edit caption",
        description: error instanceof Error ? error.message : "Please try again.",
        variant: "destructive",
      });
    } finally {
      setEditingCaption(false);
    }
  };

  const hasVideo = Boolean(toEmbed(form.videoUrl));
  const valid = Boolean(
    (form.photo || hasVideo) && form.title.trim() && form.description.trim() &&
    form.category && form.location.trim() &&
    (form.pricing === "free" || form.price.trim()) && termsAccepted,
  );

  const publish = async () => {
    if (!user || !valid || submitting) return;
    setSubmitting(true);
    try {
      let imageUrl: string | null = videoThumb(form.videoUrl);
      if (form.photo) {
        setStage("Preparing photo");
        const compressed = await compressImage(form.photo, { maxDim: 1350, quality: 0.82 });
        const extension = compressed.name.split(".").pop() || "webp";
        setStage("Uploading");
        setProgress(0);
        imageUrl = await uploadWithProgress({
          bucket: "event-images",
          path: `${user.id}/${Date.now()}.${extension}`,
          file: compressed,
          contentType: compressed.type || "image/webp",
          onProgress: setProgress,
        });
      }
      setStage("Publishing");
      const { error } = await supabase.from("events").insert({
        user_id: user.id,
        title: form.title.toUpperCase(),
        description: form.description,
        image_url: imageUrl,
        date: form.date || null,
        end_date: form.endDate || null,
        time: form.time || null,
        location: form.location,
        category: form.category,
        price: form.pricing === "free" ? "Free" : `KSh ${form.price}`,
        ticket_link: form.ticketLink || null,
        video_url: toEmbed(form.videoUrl) ? form.videoUrl.trim() : null,
        slideshow_data: sound ? { sound: { id: sound.id, title: sound.title, artist: sound.artist, cover: sound.cover } } : null,
      } as never);
      if (error) throw error;
      if (!termsAccepted) return;
      localStorage.setItem(TERMS_KEY, "1");
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["events"] }),
        queryClient.invalidateQueries({ queryKey: ["my-events"] }),
      ]);
      toast({ title: "Event published" });
      navigate("/");
    } catch (error) {
      console.error(error);
      toast({
        title: "Could not publish event",
        description: error instanceof Error ? error.message : "Please try again.",
        variant: "destructive",
      });
    } finally {
      setSubmitting(false);
      setStage("");
    }
  };

  if (!user) {
    return (
      <main className="flex min-h-screen flex-col items-center justify-center gap-4 bg-background px-6">
        <h1 className="font-display text-xl font-bold text-foreground">Sign in to create a post</h1>
        <Button onClick={() => navigate("/auth")}>Sign In</Button>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-muted/50 pb-24 lg:py-8">
      <section className="mx-auto min-h-screen w-full max-w-2xl bg-background lg:min-h-0 lg:border lg:border-border lg:shadow-sm">
        <header className="grid h-14 grid-cols-[44px_1fr_88px] items-center border-b border-border px-2">
          <Button variant="ghost" size="icon" aria-label="Go back" onClick={() => navigate(-1)}>
            <ArrowLeft />
          </Button>
          <h1 className="text-center font-display text-sm font-bold text-foreground">Create Post</h1>
          <Button size="sm" onClick={publish} disabled={!valid || submitting}>
            {submitting ? <Loader2 className="animate-spin" /> : "Publish"}
          </Button>
        </header>

        <div className="space-y-4 p-4">
          <div className="rounded-md border border-border bg-card">
            <div className="flex items-center justify-between border-b border-border/70 px-3 py-2">
              <span className="text-xs font-semibold text-foreground">Caption</span>
              <Button
                type="button"
                size="sm"
                variant="ghost"
                className="h-7 px-2 text-[11px] text-primary"
                onClick={editCaptionWithAI}
                disabled={editingCaption || !form.description.trim()}
              >
                {editingCaption ? <Loader2 className="animate-spin" /> : <Sparkles />}
                AI edit
              </Button>
            </div>
            <textarea
              value={form.description}
              onChange={(event) => update("description", event.target.value)}
              maxLength={MAX_DESC}
              rows={5}
              placeholder="Write about your event..."
              className="w-full resize-none bg-transparent px-3 py-3 text-sm text-foreground outline-none placeholder:text-muted-foreground"
            />
            <div className="flex h-10 items-center justify-between border-t border-border/70 px-2">
              <div className="flex items-center gap-1">
                <Button type="button" variant="ghost" size="icon" className="h-8 w-8" aria-label="Add photo" onClick={() => fileRef.current?.click()}>
                  <ImageIcon />
                </Button>
                <Button type="button" variant="ghost" size="icon" className="h-8 w-8" aria-label="Add sound" onClick={() => setSoundOpen(true)}>
                  <Music2 />
                </Button>
                <Button type="button" variant="ghost" size="icon" className="h-8 w-8" aria-label="Add video link" onClick={() => setShowVideo((v) => !v)}>
                  <Video />
                </Button>
              </div>
              <span className="text-[10px] text-muted-foreground">{form.description.length}/{MAX_DESC}</span>
            </div>
          </div>

          <SoundPicker open={soundOpen} onClose={() => setSoundOpen(false)} onPick={setSound} />
          {sound && (
            <div className="flex items-center gap-3 rounded-md border border-border bg-card p-2">
              <img src={sound.cover} alt="" className="h-10 w-10 rounded object-cover" />
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold text-foreground">{sound.title}</p>
                <p className="truncate text-xs text-muted-foreground">{sound.artist} · 30s preview</p>
              </div>
              <Button type="button" variant="ghost" size="icon" className="h-8 w-8" aria-label="Remove sound" onClick={() => setSound(null)}><XIcon /></Button>
            </div>
          )}
          {(showVideo || form.videoUrl) && (
            <div className="space-y-1">
              <input value={form.videoUrl} onChange={(e) => update("videoUrl", e.target.value)}
                placeholder="Paste a video link (YouTube, TikTok, Instagram, Streamable, Vimeo or .mp4)"
                className="h-10 w-full rounded-md border border-input bg-card px-3 text-sm outline-none focus:ring-2 focus:ring-ring" />
              {form.videoUrl && !toEmbed(form.videoUrl) && <p className="text-[11px] text-destructive">This link can't be played — try another.</p>}
            </div>
          )}
          <input ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp" onChange={handlePhoto} className="hidden" />
          <div className="flex items-start gap-3">
            {form.photoPreview ? (
              <div className="relative h-24 w-20 shrink-0 overflow-hidden rounded-md border border-border bg-muted">
                <img src={form.photoPreview} alt="Event poster preview" className="h-full w-full object-contain" />
                <Button
                  type="button"
                  variant="secondary"
                  size="icon"
                  className="absolute right-1 top-1 h-6 w-6"
                  aria-label="Remove photo"
                  onClick={() => setForm((current) => ({ ...current, photo: null, photoPreview: "" }))}
                >
                  <XIcon />
                </Button>
              </div>
            ) : (
              <Button type="button" variant="outline" className="h-24 w-20 shrink-0 flex-col gap-1 px-1 text-[10px]" onClick={() => fileRef.current?.click()}>
                <ImageIcon className="h-5 w-5" />
                Add poster
              </Button>
            )}
            <div className="min-w-0 flex-1 space-y-2">
              <input
                value={form.title}
                onChange={(event) => update("title", event.target.value.toUpperCase())}
                maxLength={MAX_TITLE}
                placeholder="EVENT TITLE"
                className="h-10 w-full rounded-md border border-input bg-card px-3 text-sm font-semibold uppercase outline-none focus:ring-2 focus:ring-ring"
              />
              <div className="flex items-center justify-between rounded-md border border-border bg-card px-3 py-2">
                <span className="text-xs text-muted-foreground">Post privacy</span>
                <select value={form.privacy} onChange={(event) => update("privacy", event.target.value as "public" | "followers")} className="bg-transparent text-xs font-semibold text-foreground outline-none">
                  <option value="public">Public</option>
                  <option value="followers">Followers</option>
                </select>
              </div>
              {form.photo && (
                <Button type="button" variant="ghost" size="sm" className="h-7 px-2 text-[10px] text-primary" onClick={() => scanPoster(form.photo)} disabled={scanning}>
                  {scanning ? <Loader2 className="animate-spin" /> : <RotateCcw />}
                  {scanning ? "Reading poster" : "Scan poster again"}
                </Button>
              )}
            </div>
          </div>

          <div className="rounded-md border border-border bg-card p-3">
            <p className="mb-3 text-xs font-semibold text-foreground">Event details</p>
            <div className="grid grid-cols-2 gap-2">
              <label className="space-y-1 text-xs text-muted-foreground">
                <span>Date (optional)</span>
                <input type="date" min={today} value={form.date} onChange={(event) => update("date", event.target.value)} aria-label="Optional start date" className="h-10 w-full rounded-md border border-input bg-background px-2 text-sm text-foreground outline-none focus:ring-2 focus:ring-ring" />
              </label>
              <label className="space-y-1 text-xs text-muted-foreground">
                <span>Time (optional)</span>
                <input type="time" value={form.time} onChange={(event) => update("time", event.target.value)} aria-label="Optional start time" className="h-10 w-full rounded-md border border-input bg-background px-2 text-sm text-foreground outline-none focus:ring-2 focus:ring-ring" />
              </label>
              <select value={form.category} onChange={(event) => update("category", event.target.value)} aria-label="Category" className="h-10 rounded-md border border-input bg-background px-2 text-xs outline-none focus:ring-2 focus:ring-ring">
                <option value="">Category</option>
                {categories.map((category) => <option key={category}>{category}</option>)}
              </select>
              <input value={form.location} onChange={(event) => update("location", event.target.value)} placeholder="Location" aria-label="Location" className="h-10 rounded-md border border-input bg-background px-3 text-xs outline-none focus:ring-2 focus:ring-ring" />
              <select value={form.pricing} onChange={(event) => update("pricing", event.target.value as "free" | "paid")} aria-label="Pricing" className="h-10 rounded-md border border-input bg-background px-2 text-xs outline-none focus:ring-2 focus:ring-ring">
                <option value="free">Free</option>
                <option value="paid">Paid</option>
              </select>
              {form.pricing === "paid" ? (
                <input value={form.price} onChange={(event) => update("price", event.target.value)} placeholder="Price in KSh" aria-label="Price" className="h-10 rounded-md border border-input bg-background px-3 text-xs outline-none focus:ring-2 focus:ring-ring" />
              ) : (
                <input type="date" min={today} value={form.endDate} onChange={(event) => update("endDate", event.target.value)} aria-label="Optional end date" className="h-10 rounded-md border border-input bg-background px-2 text-xs outline-none focus:ring-2 focus:ring-ring" />
              )}
            </div>
            <input value={form.ticketLink} onChange={(event) => update("ticketLink", event.target.value)} placeholder="Ticket link (optional)" aria-label="Ticket link" className="mt-2 h-10 w-full rounded-md border border-input bg-background px-3 text-xs outline-none focus:ring-2 focus:ring-ring" />
          </div>

          {!termsAccepted && (
            <label className="flex items-start gap-2 rounded-md border border-border bg-card p-3 text-[11px] text-muted-foreground">
              <input
                type="checkbox"
                className="mt-0.5 accent-primary"
                checked={termsAccepted}
                onChange={(event) => {
                  const accepted = event.target.checked;
                  setTermsAccepted(accepted);
                  if (accepted) localStorage.setItem(TERMS_KEY, "1");
                }}
              />
              <span>I confirm this is a real event and accept the posting terms. Posting is free.</span>
            </label>
          )}

          {submitting && (
            <div className="space-y-1">
              <div className="h-1.5 overflow-hidden rounded-full bg-muted">
                <div className="h-full bg-primary transition-all" style={{ width: `${stage === "Uploading" ? progress : stage === "Publishing" ? 100 : 15}%` }} />
              </div>
              <p className="text-center text-[10px] text-muted-foreground">{stage}{stage === "Uploading" ? ` ${progress}%` : ""}</p>
            </div>
          )}

          <div className="flex justify-end gap-2 border-t border-border pt-4">
            <Button variant="ghost" onClick={() => navigate(-1)} disabled={submitting}>Cancel</Button>
            <Button onClick={publish} disabled={!valid || submitting}>
              {submitting ? <Loader2 className="animate-spin" /> : "Publish"}
            </Button>
          </div>
        </div>
      </section>
    </main>
  );
};

export default PostEvent;
