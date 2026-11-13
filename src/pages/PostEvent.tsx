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
import { Music2, Video, MapPin, Plus, ChevronRight, Globe, Lock, MoreHorizontal, Share2, MessageCircle, Send, Link2, FileText } from "lucide-react";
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
      // Photo fills the whole frame edge to edge — no side strips, no stretching.
      const cover = Math.max(width / img.width, height / img.height);
      context.drawImage(img, (width - img.width * cover) / 2, (height - img.height * cover) / 2, img.width * cover, img.height * cover);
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
        location: form.location.trim() || "FindFest",
        category: "Community",
        price: "Free",
        ticket_link: form.ticketLink.trim() || null,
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

  const DRAFT_KEY = "findfest_post_draft";
  const saveDraft = () => {
    localStorage.setItem(DRAFT_KEY, JSON.stringify({ description: form.description, location: form.location, ticketLink: form.ticketLink, privacy: form.privacy }));
    toast({ title: "Saved to drafts" });
  };
  const loadDraft = () => {
    const raw = localStorage.getItem(DRAFT_KEY);
    if (!raw) return toast({ title: "No drafts yet" });
    const d = JSON.parse(raw);
    setForm((c) => ({ ...c, ...d }));
    toast({ title: "Draft loaded" });
  };
  const addTag = (ch: string) => update("description", `${form.description}${form.description && !form.description.endsWith(" ") ? " " : ""}${ch}`);
  const prompts = ["what's happening near you?", "share the vibe 🔥", "best moment of the day"];

  return (
    <main className="min-h-screen bg-background pb-28">
      <section className="mx-auto w-full max-w-2xl">
        <header className="flex h-12 items-center px-2">
          <button aria-label="Go back" onClick={() => navigate(-1)} className="p-2"><ArrowLeft className="h-6 w-6" /></button>
        </header>

        <input ref={fileRef} type="file" multiple accept="image/jpeg,image/png,image/webp" onChange={handlePhoto} className="hidden" />

        <div className="flex gap-3 px-4">
          <textarea value={form.description} onChange={(e) => update("description", e.target.value)}
            maxLength={asStory ? undefined : MAX_DESC} rows={6} placeholder="Add a description…"
            className="min-h-[150px] flex-1 resize-none bg-transparent text-[15px] text-foreground outline-none placeholder:text-muted-foreground" />
          <div className="relative h-[150px] w-[112px] shrink-0 overflow-hidden rounded-lg bg-muted">
            {form.photoPreview ? (
              <>
                <img src={form.photoPreview} alt="Preview" className="h-full w-full object-cover" />
                <span className="absolute left-2 top-1.5 text-xs font-semibold text-background drop-shadow">Preview</span>
                {photos.length > 1 && <span className="absolute right-1.5 top-1.5 rounded-full bg-foreground/60 px-1.5 text-[10px] text-background">{photos.length}</span>}
                <button type="button" onClick={() => fileRef.current?.click()} className="absolute inset-x-0 bottom-0 bg-foreground/50 py-1.5 text-xs font-semibold text-background">Edit cover</button>
              </>
            ) : (
              <button type="button" onClick={() => fileRef.current?.click()} className="flex h-full w-full flex-col items-center justify-center gap-1 text-xs text-muted-foreground">
                <ImageIcon className="h-6 w-6" /> Add photos
              </button>
            )}
          </div>
        </div>

        {photos.length > 1 && (
          <div className="mt-2 flex gap-2 overflow-x-auto px-4 hide-scrollbar">
            {photos.map((p, n) => (
              <div key={p.preview} className="relative h-14 w-14 shrink-0 overflow-hidden rounded-md">
                <img src={p.preview} alt={`Photo ${n + 1}`} className="h-full w-full object-cover" />
                <button aria-label="Remove photo" onClick={() => removePhoto(n)} className="absolute right-0.5 top-0.5 rounded-full bg-foreground/60 p-0.5"><XIcon className="h-3 w-3 text-background" /></button>
              </div>
            ))}
          </div>
        )}

        <div className="mt-3 flex flex-wrap gap-2 px-4">
          <button type="button" onClick={() => addTag("#")} className="rounded-md bg-muted px-2.5 py-1 text-sm font-semibold"># Hashtags</button>
          <button type="button" onClick={() => addTag("@")} className="rounded-md bg-muted px-2.5 py-1 text-sm font-semibold">@ Mention</button>
          <button type="button" onClick={() => setSoundOpen(true)} className="flex items-center gap-1 rounded-md bg-muted px-2.5 py-1 text-sm font-semibold"><Music2 className="h-4 w-4" /> Sound</button>
          <button type="button" onClick={() => setShowVideo((v) => !v)} className="flex items-center gap-1 rounded-md bg-muted px-2.5 py-1 text-sm font-semibold"><Video className="h-4 w-4" /> Video</button>
          <button type="button" onClick={editCaptionWithAI} disabled={editingCaption || !form.description.trim()} className="flex items-center gap-1 rounded-md bg-muted px-2.5 py-1 text-sm font-semibold text-primary disabled:opacity-50">{editingCaption ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />} AI</button>
        </div>
        <div className="mt-2 flex gap-2 overflow-x-auto px-4 hide-scrollbar">
          {prompts.map((p) => (
            <button key={p} type="button" onClick={() => update("description", form.description ? `${form.description} ${p}` : p)} className="whitespace-nowrap rounded border border-border px-2 py-1 text-xs text-muted-foreground">⊕ {p}</button>
          ))}
        </div>

        <SoundPicker open={soundOpen} onClose={() => setSoundOpen(false)} onPick={setSound} />
        {sound && (
          <div className="mx-4 mt-3 flex items-center gap-3 rounded-md bg-muted p-2">
            <img src={sound.cover} alt="" className="h-10 w-10 rounded object-cover" />
            <div className="min-w-0 flex-1"><p className="truncate text-sm font-semibold">{sound.title}</p><p className="truncate text-xs text-muted-foreground">{sound.artist}</p></div>
            <button aria-label="Remove sound" onClick={() => setSound(null)} className="p-1"><XIcon className="h-4 w-4" /></button>
          </div>
        )}
        {(showVideo || form.videoUrl) && (
          <div className="mx-4 mt-3">
            <input value={form.videoUrl} onChange={(e) => update("videoUrl", e.target.value)} placeholder="Paste a video link"
              className="h-10 w-full rounded-md bg-muted px-3 text-sm outline-none" />
            {form.videoUrl && !toEmbed(form.videoUrl) && <p className="mt-1 text-[11px] text-destructive">This link can't be played — try another.</p>}
          </div>
        )}

        <div className="mt-4 border-t border-border">
          <div className="flex items-center gap-3 px-4 py-3.5">
            <MapPin className="h-5 w-5 shrink-0" />
            <input value={form.location} onChange={(e) => update("location", e.target.value)} placeholder="Add location" className="flex-1 bg-transparent text-[15px] font-semibold outline-none placeholder:text-foreground" />
            {form.location && <button aria-label="Remove location" onClick={() => update("location", "")}><XIcon className="h-5 w-5 text-muted-foreground" /></button>}
          </div>
          <div className="flex items-center gap-3 px-4 py-3.5">
            <Plus className="h-5 w-5 shrink-0" />
            <input value={form.ticketLink} onChange={(e) => update("ticketLink", e.target.value)} placeholder="Add link" className="flex-1 bg-transparent text-[15px] font-semibold outline-none placeholder:text-foreground" />
            {!form.ticketLink && <span className="h-1.5 w-1.5 rounded-full bg-primary" />}
            <ChevronRight className="h-5 w-5 text-muted-foreground" />
          </div>
          <button type="button" onClick={() => update("privacy", form.privacy === "public" ? "followers" : "public")} className="flex w-full items-center gap-3 px-4 py-3.5 text-left">
            <Globe className="h-5 w-5 shrink-0" />
            <span className="flex-1 text-[15px] font-semibold">{form.privacy === "public" ? "Everyone can view this post" : "Only followers can view this post"}</span>
            <ChevronRight className="h-5 w-5 text-muted-foreground" />
          </button>
          <div className="flex items-center gap-3 px-4 py-3.5">
            <Lock className="h-5 w-5 shrink-0" />
            <div className="flex-1"><p className="text-[15px] font-semibold">Share as story</p><p className="text-xs text-muted-foreground">Long text post, no character limit</p></div>
            <Switch checked={asStory} onCheckedChange={setAsStory} />
          </div>
          {form.photo && (
            <button type="button" onClick={() => form.photo && scanPoster(form.photo)} disabled={scanning} className="flex w-full items-center gap-3 px-4 py-3.5 text-left">
              {scanning ? <Loader2 className="h-5 w-5 animate-spin" /> : <MoreHorizontal className="h-5 w-5" />}
              <div className="flex-1"><p className="text-[15px] font-semibold">More options</p><p className="text-xs text-muted-foreground">Fill details from photo with AI</p></div>
              <ChevronRight className="h-5 w-5 text-muted-foreground" />
            </button>
          )}
          {!form.photo && !form.videoUrl.trim() && (asStory || form.description.length <= TEXT_POST_MAX) && (
            <div className="flex items-center gap-3 px-4 py-3.5">
              <span className="flex-1 text-[15px] font-semibold">Background</span>
              <button type="button" onClick={() => setTextBg(null)} aria-label="No background" className={`h-7 w-7 rounded-full border border-border bg-background ${!textBg ? "ring-2 ring-primary" : ""}`} />
              {TEXT_BGS.map((b) => (
                <button key={b.id} type="button" onClick={() => setTextBg(b.id)} aria-label={b.id} style={{ background: b.css }} className={`h-7 w-7 rounded-full ${textBg === b.id ? "ring-2 ring-primary" : ""}`} />
              ))}
            </div>
          )}
          <div className="flex items-center gap-3 px-4 py-3.5">
            <Share2 className="h-5 w-5 shrink-0" />
            <span className="flex-1 text-[15px] font-semibold">Share to</span>
            {[MessageCircle, Send, Link2].map((I, i) => (
              <span key={i} className="flex h-9 w-9 items-center justify-center rounded-full bg-muted"><I className="h-4 w-4 text-muted-foreground" /></span>
            ))}
          </div>
        </div>

        <div className="mx-4 flex gap-3">
          <button type="button" onClick={saveDraft} disabled={submitting} className="flex h-12 flex-1 items-center justify-center gap-2 rounded-lg bg-muted text-[15px] font-semibold">
            <FileText className="h-5 w-5" /> Save as draft
          </button>
          <button type="button" onClick={publish} disabled={!valid || submitting} className="flex h-12 flex-1 items-center justify-center gap-2 rounded-lg bg-primary text-[15px] font-semibold text-primary-foreground disabled:opacity-50">
            {submitting ? <Loader2 className="h-5 w-5 animate-spin" /> : <Sparkles className="h-5 w-5" />} Post
          </button>
        </div>

        {!termsAccepted && (
          <label className="mx-4 flex items-start gap-2 text-[11px] text-muted-foreground">
            <input type="checkbox" className="mt-0.5 accent-primary" checked={termsAccepted}
              onChange={(e) => { setTermsAccepted(e.target.checked); if (e.target.checked) localStorage.setItem(TERMS_KEY, "1"); }} />
            <span>I accept the posting terms. Posting is free.</span>
          </label>
        )}
      </section>

      <div className="fixed inset-x-0 bottom-0 z-40 bg-background px-3 pb-4 pt-2">
        {submitting && (
          <div className="mb-2 h-1 overflow-hidden rounded-full bg-muted">
            <div className="h-full bg-primary transition-all" style={{ width: `${stage === "Publishing" ? 100 : progress || 15}%` }} />
          </div>
        )}
        <div className="mx-auto flex max-w-2xl gap-3">
          <button type="button" onClick={saveDraft} onDoubleClick={loadDraft} disabled={submitting} className="flex h-12 flex-1 items-center justify-center gap-2 rounded-lg bg-muted text-[15px] font-semibold">
            <FileText className="h-5 w-5" /> Drafts
          </button>
          <button type="button" onClick={publish} disabled={!valid || submitting} className="flex h-12 flex-1 items-center justify-center gap-2 rounded-lg bg-primary text-[15px] font-semibold text-primary-foreground disabled:opacity-50">
            {submitting ? <Loader2 className="h-5 w-5 animate-spin" /> : <Sparkles className="h-5 w-5" />} Post
          </button>
        </div>
      </div>
    </main>
  );
};

export default PostEvent;
