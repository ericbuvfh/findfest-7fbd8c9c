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
import { toEmbed, videoThumb } from "@/lib/deezer";
import { Music2, Video } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { connectivity } from "@/lib/connectivity";
import { queuePost } from "@/lib/syncEngine";
import { TEXT_BGS, TEXT_POST_MAX } from "@/lib/textPost";
import { localDb } from "@/lib/localDb";
import { Switch } from "@/components/ui/switch";

const MAX_TITLE = 80;
const MAX_DESC = 250;
const MAX_PHOTOS = 10;
const TERMS_KEY = "findfest_terms_accepted_v1";

const fitToPostFrame = (file: File): Promise<{ file: File; preview: string }> =>
  new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      // Standard 16:9 frame (1280x720). Whole photo is fitted inside — never cropped or stretched.
      const width = 1280;
      const height = 720;
      const canvas = document.createElement("canvas");
      canvas.width = width;
      canvas.height = height;
      const context = canvas.getContext("2d");
      if (!context) {
        URL.revokeObjectURL(url);
        reject(new Error("Image processing is unavailable"));
        return;
      }
      // Soft blurred copy fills the empty sides
      const cover = Math.max(width / img.width, height / img.height);
      context.filter = "blur(28px) brightness(0.8)";
      context.drawImage(img, (width - img.width * cover) / 2, (height - img.height * cover) / 2, img.width * cover, img.height * cover);
      context.filter = "none";
      // Full, uncropped photo on top
      const contain = Math.min(width / img.width, height / img.height);
      const fittedWidth = img.width * contain;
      const fittedHeight = img.height * contain;
      context.drawImage(img, (width - fittedWidth) / 2, (height - fittedHeight) / 2, fittedWidth, fittedHeight);
      URL.revokeObjectURL(url);
      const MAX_BYTES = 450 * 1024;
      const encode = (quality: number) => {
        canvas.toBlob((blob) => {
          if (!blob) {
            reject(new Error("Could not prepare this image"));
            return;
          }
          if (blob.size > MAX_BYTES && quality > 0.5) return encode(quality - 0.1);
          const type = blob.type || "image/jpeg";
          const ext = type.includes("webp") ? "webp" : "jpg";
          const fitted = new File([blob], `post-${Date.now()}.${ext}`, { type });
          resolve({ file: fitted, preview: URL.createObjectURL(fitted) });
        }, "image/webp", quality);
      };
      encode(0.88);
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
  const { user, profile } = useAuth();
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const fileRef = useRef<HTMLInputElement>(null);
  const today = new Date().toISOString().split("T")[0];
  const [termsAccepted, setTermsAccepted] = useState(true);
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
  const [textBg, setTextBg] = useState<string | null>(null);
  const [asStory, setAsStory] = useState(false);
  const [photos, setPhotos] = useState<{ file: File; preview: string }[]>([]);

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

  const syncFirst = (list: { file: File; preview: string }[]) => {
    setPhotos(list);
    setForm((current) => ({ ...current, photo: list[0]?.file || null, photoPreview: list[0]?.preview || "" }));
  };

  const handlePhoto = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(event.target.files || []);
    event.target.value = "";
    if (!files.length) return;
    const added: { file: File; preview: string }[] = [];
    for (const file of files.slice(0, MAX_PHOTOS - photos.length)) {
      if (file.size > 10 * 1024 * 1024) {
        toast({ title: "Image too large", description: `${file.name} is over 10MB.`, variant: "destructive" });
        continue;
      }
      try { added.push(await fitToPostFrame(file)); }
      catch { added.push({ file, preview: URL.createObjectURL(file) }); }
    }
    syncFirst([...photos, ...added]);
  };

  const removePhoto = (n: number) => syncFirst(photos.filter((_, i) => i !== n));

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
  const valid = Boolean((form.photo || hasVideo || form.description.trim() || sound) && termsAccepted);

  const publish = async () => {
    if (!user || !valid || submitting) return;
    setSubmitting(true);
    if (!connectivity.isCloud()) {
      // Offline-first: save locally, sync automatically when back online.
      try {
        const photo = form.photo ? await compressImage(form.photo, { maxDim: 1350, quality: 0.82 }) : null;
        await queuePost({
          user_id: user.id,
          description: form.description,
          photo,
          photo_type: photo?.type,
          image_url: videoThumb(form.videoUrl),
          video_url: toEmbed(form.videoUrl) ? form.videoUrl.trim() : null,
          slideshow_data: (() => { const d: Record<string, unknown> = {}; if (sound) d.sound = { id: sound.id, title: sound.title, artist: sound.artist, cover: sound.cover, preview: (sound as { preview?: string }).preview }; if (textBg && !form.photo && !form.videoUrl.trim() && form.description.length <= TEXT_POST_MAX) d.bg = textBg; return Object.keys(d).length ? d : null; })(),
          author_name: (profile as { full_name?: string } | null)?.full_name || "You",
          author_avatar: (profile as { avatar_url?: string } | null)?.avatar_url || null,
        });
        localStorage.setItem(TERMS_KEY, "1");
        await queryClient.invalidateQueries({ queryKey: ["outbox"] });
        toast({ title: "Saved on your phone", description: "It will post automatically when you're back online." });
        navigate("/");
      } catch (error) {
        console.error(error);
        toast({ title: "Could not save", variant: "destructive" });
      } finally {
        setSubmitting(false);
      }
      return;
    }
    try {
      let imageUrl: string | null = videoThumb(form.videoUrl);
      const uploaded: string[] = [];
      for (let n = 0; n < photos.length; n++) {
        setStage(photos.length > 1 ? `Uploading ${n + 1}/${photos.length}` : "Uploading");
        setProgress(0);
        const compressed = await compressImage(photos[n].file, { maxDim: 1350, quality: 0.82 });
        const extension = compressed.name.split(".").pop() || "webp";
        uploaded.push(await uploadWithProgress({
          bucket: "event-images",
          path: `${user.id}/${Date.now()}-${n}.${extension}`,
          file: compressed,
          contentType: compressed.type || "image/webp",
          onProgress: setProgress,
        }));
      }
      if (uploaded.length) imageUrl = uploaded[0];
      setStage("Publishing");
      const autoTitle = (form.description.trim().split(/\s+/).slice(0, 6).join(" ") || "Post").slice(0, MAX_TITLE);
      const { error } = await supabase.from("events").insert({
        user_id: user.id,
        title: autoTitle.toUpperCase(),
        description: form.description,
        image_url: imageUrl,
        date: today,
        end_date: null,
        time: "12:00",
        location: "Blaze",
        category: "Community",
        price: "Free",
        ticket_link: null,
        video_url: toEmbed(form.videoUrl) ? form.videoUrl.trim() : null,
        slideshow_data: (() => { const d: Record<string, unknown> = {}; if (uploaded.length > 1) d.frames = uploaded.map((url) => ({ url })); if (form.privacy !== "public") d.privacy = form.privacy; if (sound) d.sound = { id: sound.id, title: sound.title, artist: sound.artist, cover: sound.cover, preview: (sound as { preview?: string }).preview }; if (textBg && !form.photo && !form.videoUrl.trim() && form.description.length <= TEXT_POST_MAX) d.bg = textBg; return Object.keys(d).length ? d : null; })(),
      } as never);
      if (error) throw error;
      localStorage.setItem(TERMS_KEY, "1");
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["events"] }),
        queryClient.invalidateQueries({ queryKey: ["my-events"] }),
      ]);
      toast({ title: "Posted" });
      navigate("/");
    } catch (error) {
      console.error(error);
      toast({
        title: "Could not post",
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
          {/* Photos — above the caption. Pick one or many. */}
          <input ref={fileRef} type="file" multiple accept="image/jpeg,image/png,image/webp" onChange={handlePhoto} className="hidden" />
          <div className="flex items-start gap-3">
            <div className="flex min-w-0 flex-1 gap-2 overflow-x-auto hide-scrollbar">
              {photos.map((p, n) => (
                <div key={p.preview} className="relative h-24 w-20 shrink-0 overflow-hidden rounded-md border border-border bg-muted">
                  <img src={p.preview} alt={`Photo ${n + 1}`} className="h-full w-full object-cover" />
                  <Button type="button" variant="secondary" size="icon" className="absolute right-1 top-1 h-6 w-6" aria-label="Remove photo" onClick={() => removePhoto(n)}>
                    <XIcon />
                  </Button>
                </div>
              ))}
              {photos.length < MAX_PHOTOS && (
                <Button type="button" variant="outline" className="h-24 w-20 shrink-0 flex-col gap-1 px-1 text-[10px]" onClick={() => fileRef.current?.click()}>
                  <ImageIcon className="h-5 w-5" />
                  {photos.length ? "Add more" : "Add photos"}
                </Button>
              )}
            </div>
            <div className="w-28 shrink-0 rounded-md border border-border bg-card px-2 py-2">
              <span className="block text-[10px] text-muted-foreground">Who can see</span>
              <select value={form.privacy} onChange={(event) => update("privacy", event.target.value as "public" | "followers")} className="w-full bg-transparent text-xs font-bold text-foreground outline-none">
                <option value="public">Public</option>
                <option value="followers">Private</option>
              </select>
            </div>
          </div>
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
                Edit with AI
              </Button>
            </div>
            <textarea
              value={form.description}
              onChange={(event) => update("description", event.target.value)}
              maxLength={asStory ? undefined : MAX_DESC}
              rows={5}
              placeholder="What's on your mind?"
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
                <Button type="button" variant="ghost" size="icon" className="h-8 w-8 text-base font-bold" aria-label="Add hashtag" onClick={() => update("description", `${form.description}${form.description && !form.description.endsWith(" ") ? " " : ""}#`)}>#</Button>
                <Button type="button" variant="ghost" size="icon" className="h-8 w-8 text-base font-bold" aria-label="Tag someone" onClick={() => update("description", `${form.description}${form.description && !form.description.endsWith(" ") ? " " : ""}@`)}>@</Button>
              </div>
              <span className="text-[10px] text-muted-foreground">{asStory ? form.description.length : `${form.description.length}/${MAX_DESC}`}</span>
            </div>
          </div>

          {!form.photo && !form.videoUrl.trim() && (asStory || form.description.length <= TEXT_POST_MAX) && (
            <div className="rounded-md border border-border bg-card p-3">
              <p className="mb-2 text-xs font-semibold text-foreground">Background colour (text only)</p>
              <div className="flex gap-2">
                <button type="button" onClick={() => setTextBg(null)} aria-label="No background" className={`h-8 w-8 rounded-md border border-border bg-card ${!textBg ? "ring-2 ring-primary ring-offset-1" : ""}`} />
                {TEXT_BGS.map((b) => (
                  <button key={b.id} type="button" onClick={() => setTextBg(b.id)} aria-label={b.id} style={{ background: b.css }} className={`h-8 w-8 rounded-md ${textBg === b.id ? "ring-2 ring-primary ring-offset-1" : ""}`} />
                ))}
              </div>
              {textBg && form.description.trim() && (
                <div className="mt-3 flex min-h-[140px] items-center justify-center rounded-md p-4 text-center text-lg font-bold" style={{ background: TEXT_BGS.find((b) => b.id === textBg)?.css, color: "#fff" }}>{form.description}</div>
              )}
              <label className="mt-3 flex items-center justify-between">
                <span className="text-xs text-foreground"><span className="font-semibold">Share as story</span> — long text post, no character limit</span>
                <Switch checked={asStory} onCheckedChange={setAsStory} />
              </label>
            </div>
          )}
          {form.photo && (
            <Button type="button" variant="outline" size="sm" onClick={() => form.photo && scanPoster(form.photo)} disabled={scanning}>
              {scanning ? <Loader2 className="animate-spin" /> : <Sparkles />} Edit with AI (fill from photo)
            </Button>
          )}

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
              <span>I accept the posting terms. Posting is free.</span>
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
