import { ArrowLeft } from "lucide-react";
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { categories } from "@/data/events";

const PostEvent = () => {
  const navigate = useNavigate();
  const [form, setForm] = useState({
    title: "",
    location: "",
    date: "",
    time: "",
    description: "",
    category: "",
    price: "Free",
  });

  const update = (key: string, value: string) =>
    setForm((prev) => ({ ...prev, [key]: value }));

  return (
    <div className="min-h-screen bg-background pb-24">
      <header className="flex items-center gap-3 px-4 py-4">
        <button onClick={() => navigate(-1)}>
          <ArrowLeft className="h-6 w-6 text-foreground" />
        </button>
        <h1 className="font-display text-xl font-bold">Post Event</h1>
      </header>

      <div className="space-y-4 px-4">
        {[
          { key: "title", label: "Title Event", placeholder: "Event name" },
          { key: "location", label: "Location", placeholder: "Where is it?" },
          { key: "description", label: "Description", placeholder: "Tell people about your event...", multiline: true },
        ].map(({ key, label, placeholder, multiline }) => (
          <div key={key}>
            <label className="mb-1 block text-xs font-medium text-muted-foreground">{label}</label>
            {multiline ? (
              <textarea
                placeholder={placeholder}
                value={(form as any)[key]}
                onChange={(e) => update(key, e.target.value)}
                rows={3}
                className="w-full rounded-xl border border-input bg-card px-4 py-3 text-sm text-card-foreground outline-none focus:ring-2 focus:ring-primary/30"
              />
            ) : (
              <input
                type="text"
                placeholder={placeholder}
                value={(form as any)[key]}
                onChange={(e) => update(key, e.target.value)}
                className="w-full rounded-xl border border-input bg-card px-4 py-3 text-sm text-card-foreground outline-none focus:ring-2 focus:ring-primary/30"
              />
            )}
          </div>
        ))}

        {/* Date/Time */}
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="mb-1 block text-xs font-medium text-muted-foreground">Date</label>
            <input
              type="date"
              value={form.date}
              onChange={(e) => update("date", e.target.value)}
              className="w-full rounded-xl border border-input bg-card px-4 py-3 text-sm text-card-foreground outline-none focus:ring-2 focus:ring-primary/30"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-muted-foreground">Time</label>
            <input
              type="time"
              value={form.time}
              onChange={(e) => update("time", e.target.value)}
              className="w-full rounded-xl border border-input bg-card px-4 py-3 text-sm text-card-foreground outline-none focus:ring-2 focus:ring-primary/30"
            />
          </div>
        </div>

        {/* Category */}
        <div>
          <label className="mb-1 block text-xs font-medium text-muted-foreground">Category</label>
          <select
            value={form.category}
            onChange={(e) => update("category", e.target.value)}
            className="w-full rounded-xl border border-input bg-card px-4 py-3 text-sm text-card-foreground outline-none focus:ring-2 focus:ring-primary/30"
          >
            <option value="">Select category</option>
            {categories.map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
        </div>

        {/* Price */}
        <div>
          <label className="mb-1 block text-xs font-medium text-muted-foreground">Price</label>
          <div className="flex gap-2">
            {["Free", "KSh 50", "KSh 100", "KSh 500"].map((p) => (
              <button
                key={p}
                onClick={() => update("price", p)}
                className={`rounded-full px-4 py-2 text-xs font-medium transition-colors ${
                  form.price === p
                    ? "bg-primary text-primary-foreground"
                    : "bg-muted text-muted-foreground"
                }`}
              >
                {p}
              </button>
            ))}
          </div>
        </div>

        {/* M-Pesa */}
        <div className="rounded-xl bg-accent/50 p-3">
          <p className="text-xs text-muted-foreground">Posting fee</p>
          <p className="font-display text-lg font-bold text-foreground">
            KSh 50 <span className="text-sm font-normal text-green-600">M-Pesa</span>
          </p>
        </div>

        {/* Post Button */}
        <button className="w-full rounded-xl bg-primary py-3.5 font-display text-base font-bold text-primary-foreground shadow-lg transition-all hover:opacity-90 active:scale-[0.98]">
          Post Event
        </button>
      </div>
    </div>
  );
};

export default PostEvent;
