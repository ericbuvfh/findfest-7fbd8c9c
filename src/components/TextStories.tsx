import { useEffect, useState } from "react";
import { X } from "lucide-react";
import { localDb } from "@/lib/localDb";
import { bgCss } from "@/lib/textPost";

export interface TextStory { id: string; kind: "text_story"; text: string; bg: string; author: string; created_at: string }

/** Text stories saved on this device — readable fully offline for 24 hours. */
const TextStories = () => {
  const [stories, setStories] = useState<TextStory[]>([]);
  const [open, setOpen] = useState<TextStory | null>(null);

  useEffect(() => {
    localDb.getAll<TextStory>("posts").then((all) => {
      const cutoff = Date.now() - 24 * 3600 * 1000;
      setStories(all.filter((p) => p.kind === "text_story" && new Date(p.created_at).getTime() > cutoff));
    }).catch(() => {});
  }, []);

  if (!stories.length) return null;

  return (
    <>
      <div className="mb-2 flex gap-2 overflow-x-auto bg-card px-3 py-2 hide-scrollbar">
        {stories.map((s) => (
          <button key={s.id} onClick={() => setOpen(s)} className="flex h-32 w-24 shrink-0 items-center justify-center rounded-lg p-2 text-center" style={{ background: bgCss(s.bg) ?? undefined }}>
            <span className="line-clamp-5 text-[11px] font-bold text-white">{s.text}</span>
          </button>
        ))}
      </div>
      {open && (
        <div className="fixed inset-0 z-[70] flex items-center justify-center p-8" style={{ background: bgCss(open.bg) ?? undefined }} onClick={() => setOpen(null)}>
          <button aria-label="Close" className="absolute right-4 top-4 text-white"><X className="h-6 w-6" /></button>
          <p className="absolute left-4 top-4 text-sm font-semibold text-white">{open.author}</p>
          <p className="whitespace-pre-line text-center text-2xl font-bold text-white">{open.text}</p>
        </div>
      )}
    </>
  );
};

export default TextStories;
