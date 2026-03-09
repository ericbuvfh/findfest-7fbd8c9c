import { ArrowLeft, Camera, Loader2 } from "lucide-react";
import { useState, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar";
import { useToast } from "@/hooks/use-toast";

const EditProfilePage = () => {
  const navigate = useNavigate();
  const { user, profile, refreshProfile } = useAuth();
  const { toast } = useToast();
  const fileRef = useRef<HTMLInputElement>(null);
  const [saving, setSaving] = useState(false);

  const [form, setForm] = useState({
    full_name: profile?.full_name || "",
    username: profile?.username || "",
    bio: profile?.bio || "",
    phone: profile?.phone || "",
    tiktok_url: profile?.tiktok_url || "",
    youtube_url: profile?.youtube_url || "",
    facebook_url: profile?.facebook_url || "",
    whatsapp: profile?.whatsapp || "",
  });
  const [avatarFile, setAvatarFile] = useState<File | null>(null);
  const [avatarPreview, setAvatarPreview] = useState(profile?.avatar_url || "");

  const update = (key: string, value: string) => setForm((p) => ({ ...p, [key]: value }));

  const initials = (form.full_name || "U").split(" ").map((n) => n[0]).join("").toUpperCase();

  const handlePhoto = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      toast({ title: "Image must be under 5MB", variant: "destructive" });
      return;
    }
    setAvatarFile(file);
    setAvatarPreview(URL.createObjectURL(file));
  };

  const handleSave = async () => {
    if (!user) return;
    setSaving(true);
    try {
      let avatarUrl = profile?.avatar_url || "";

      if (avatarFile) {
        const ext = avatarFile.name.split(".").pop();
        const path = `${user.id}/${Date.now()}.${ext}`;
        const { error: uploadErr } = await supabase.storage.from("avatars").upload(path, avatarFile);
        if (!uploadErr) {
          const { data } = supabase.storage.from("avatars").getPublicUrl(path);
          avatarUrl = data.publicUrl;
        }
      }

      const { error } = await supabase
        .from("profiles")
        .update({
          full_name: form.full_name,
          username: form.username,
          bio: form.bio,
          phone: form.phone,
          avatar_url: avatarUrl,
          tiktok_url: form.tiktok_url || null,
          youtube_url: form.youtube_url || null,
          facebook_url: form.facebook_url || null,
          whatsapp: form.whatsapp || null,
        } as any)
        .eq("id", user.id);

      if (error) throw error;
      await refreshProfile();
      toast({ title: "Profile updated!" });
      navigate(-1);
    } catch (err: any) {
      toast({ title: "Failed to update", description: err.message, variant: "destructive" });
    } finally {
      setSaving(false);
    }
  };

  if (!user) {
    navigate("/auth");
    return null;
  }

  const fields = [
    { label: "Full Name", key: "full_name", placeholder: "Your full name" },
    { label: "Username", key: "username", placeholder: "username" },
    { label: "Bio", key: "bio", placeholder: "Tell us about yourself", multiline: true },
    { label: "Phone", key: "phone", placeholder: "+254 712 345 678" },
  ];

  const socialFields = [
    { label: "TikTok", key: "tiktok_url", placeholder: "https://tiktok.com/@username", icon: "🎵" },
    { label: "YouTube", key: "youtube_url", placeholder: "https://youtube.com/@channel", icon: "📺" },
    { label: "Facebook", key: "facebook_url", placeholder: "https://facebook.com/profile", icon: "📘" },
    { label: "WhatsApp", key: "whatsapp", placeholder: "+254 712 345 678", icon: "💬" },
  ];

  return (
    <div className="min-h-screen bg-background pb-24">
      <header className="flex items-center gap-3 px-4 py-4">
        <button onClick={() => navigate(-1)}>
          <ArrowLeft className="h-5 w-5 text-foreground" />
        </button>
        <h1 className="font-display text-lg font-bold">Edit Profile</h1>
      </header>

      <div className="px-4 space-y-5">
        {/* Avatar */}
        <div className="flex justify-center">
          <div className="relative">
            <Avatar className="h-24 w-24">
              {avatarPreview ? (
                <AvatarImage src={avatarPreview} alt="Avatar" />
              ) : (
                <AvatarFallback className="bg-muted text-2xl font-bold text-muted-foreground font-display">
                  {initials}
                </AvatarFallback>
              )}
            </Avatar>
            <button
              onClick={() => fileRef.current?.click()}
              className="absolute -bottom-1 -right-1 flex h-8 w-8 items-center justify-center rounded-full bg-primary shadow-md"
            >
              <Camera className="h-4 w-4 text-primary-foreground" />
            </button>
            <input ref={fileRef} type="file" accept="image/*" onChange={handlePhoto} className="hidden" />
          </div>
        </div>

        {/* Basic fields */}
        {fields.map((f) => (
          <div key={f.key}>
            <label className="mb-1 block text-xs font-medium text-muted-foreground">{f.label}</label>
            {f.multiline ? (
              <textarea
                value={(form as any)[f.key]}
                onChange={(e) => update(f.key, e.target.value)}
                placeholder={f.placeholder}
                rows={3}
                className="w-full rounded-xl border border-input bg-card px-4 py-3 text-sm text-card-foreground outline-none focus:ring-2 focus:ring-primary/30"
              />
            ) : (
              <input
                type="text"
                value={(form as any)[f.key]}
                onChange={(e) => update(f.key, e.target.value)}
                placeholder={f.placeholder}
                className="w-full rounded-xl border border-input bg-card px-4 py-3 text-sm text-card-foreground outline-none focus:ring-2 focus:ring-primary/30"
              />
            )}
          </div>
        ))}

        {/* Social Links */}
        <div className="rounded-xl border border-border p-4 space-y-3">
          <p className="text-xs font-semibold text-foreground">Social Links</p>
          {socialFields.map((f) => (
            <div key={f.key}>
              <label className="mb-1 flex items-center gap-1 text-xs text-muted-foreground">
                <span>{f.icon}</span> {f.label}
              </label>
              <input
                type="text"
                value={(form as any)[f.key]}
                onChange={(e) => update(f.key, e.target.value)}
                placeholder={f.placeholder}
                className="w-full rounded-xl border border-input bg-card px-4 py-3 text-sm text-card-foreground outline-none focus:ring-2 focus:ring-primary/30"
              />
            </div>
          ))}
        </div>

        <button
          onClick={handleSave}
          disabled={saving}
          className="w-full rounded-xl bg-primary py-3.5 font-display text-sm font-bold text-primary-foreground shadow-lg transition-all active:scale-[0.98] disabled:opacity-50 flex items-center justify-center gap-2"
        >
          {saving && <Loader2 className="h-4 w-4 animate-spin" />}
          Save Changes
        </button>
      </div>
    </div>
  );
};

export default EditProfilePage;
