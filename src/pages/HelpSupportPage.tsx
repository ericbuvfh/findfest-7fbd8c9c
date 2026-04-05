import { ArrowLeft, Phone, Mail, ExternalLink, HelpCircle, BookOpen } from "lucide-react";
import { useNavigate } from "react-router-dom";

const socials = [
  { name: "Facebook", url: "https://facebook.com/findfest", icon: "https://cdn.jsdelivr.net/gh/simple-icons/simple-icons/icons/facebook.svg" },
  { name: "Instagram", url: "https://instagram.com/findfest", icon: "https://cdn.jsdelivr.net/gh/simple-icons/simple-icons/icons/instagram.svg" },
  { name: "X (Twitter)", url: "https://x.com/findfest", icon: "https://cdn.jsdelivr.net/gh/simple-icons/simple-icons/icons/x.svg" },
  { name: "Reddit", url: "https://reddit.com/r/findfest", icon: "https://cdn.jsdelivr.net/gh/simple-icons/simple-icons/icons/reddit.svg" },
  { name: "TikTok", url: "https://tiktok.com/@findfest", icon: "https://cdn.jsdelivr.net/gh/simple-icons/simple-icons/icons/tiktok.svg" },
  { name: "YouTube", url: "https://youtube.com/@findfest", icon: "https://cdn.jsdelivr.net/gh/simple-icons/simple-icons/icons/youtube.svg" },
];

const faqs = [
  { q: "How do I post an event?", a: "Tap the + button on your profile or the Post button, fill in your event details, accept terms, and submit. Events are reviewed by AI before publishing." },
  { q: "Is FindFest free?", a: "Browsing and discovering events is completely free. Posting events requires a small fee of KSh 50." },
  { q: "How do I reset my password?", a: "Go to Sign In, tap 'Forgot Password', and follow the security question recovery flow." },
  { q: "Can I delete my event?", a: "Yes! Go to your profile, tap on your event, and use the delete option. Note: this action cannot be undone." },
  { q: "How do I contact an organizer?", a: "On any event page, use the WhatsApp or Email cards to reach the organizer directly." },
  { q: "How do I post a video clip?", a: "Tap the + button, choose 'Video Clip', then either paste a YouTube link or upload a file (max 2MB, 30 seconds)." },
  { q: "What is Fester AI?", a: "Fester AI is your personal event assistant. It can help you discover events, get recommendations, and plan your outings based on your preferences." },
  { q: "How do I save events?", a: "Tap the bookmark icon on any event card or in the event details page. Saved events appear in your profile under 'Favorites'." },
  { q: "Can I comment anonymously?", a: "Yes! When adding a comment on an event, toggle the 'Post anonymously' option before sending." },
  { q: "How does the map work?", a: "The Map tab shows events plotted on OpenStreetMap. Tap any marker to view event details." },
  { q: "What is the VIP Lounge?", a: "The VIP Lounge offers premium subscription tiers with benefits like no ads, early access to events, and exclusive content." },
  { q: "How do I change my profile?", a: "Go to Profile → tap Edit Profile. You can update your name, username, bio, photo, and social links." },
];

const features = [
  { title: "Event Discovery", desc: "Browse events by category, location, and trending status. Use filters to find exactly what you're looking for." },
  { title: "Live & Clips", desc: "Watch and share short event clips. Upload your own videos (max 30s, 2MB) or share YouTube links." },
  { title: "Interactive Map", desc: "See events on an interactive map powered by OpenStreetMap. Find events near you." },
  { title: "Fester AI", desc: "AI-powered event assistant that knows all about events in Kenya. Ask for recommendations and tips." },
  { title: "Social Features", desc: "Like, comment (even anonymously), share, and save events. Build your event community." },
  { title: "Organizer Tools", desc: "Post events, track RSVPs, and manage your event portfolio from your profile." },
];

const HelpSupportPage = () => {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-background pb-24">
      <header className="flex items-center gap-3 px-4 py-4">
        <button onClick={() => navigate(-1)}><ArrowLeft className="h-5 w-5 text-foreground" /></button>
        <h1 className="font-display text-xl font-bold">Help & Support</h1>
      </header>

      <div className="space-y-5 px-4">
        {/* Contact */}
        <div className="rounded-2xl bg-card p-5 shadow-sm ring-1 ring-border/30 space-y-3">
          <h2 className="font-display text-sm font-bold text-foreground">Contact Us</h2>
          <a href="tel:0715612501" className="flex items-center gap-3 text-sm text-foreground">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary/10"><Phone className="h-4 w-4 text-primary" /></div>
            <span>0715612501</span>
          </a>
          <a href="mailto:info@findfest.site" className="flex items-center gap-3 text-sm text-foreground">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary/10"><Mail className="h-4 w-4 text-primary" /></div>
            <span>info@findfest.site</span>
          </a>
        </div>

        {/* Follow Us */}
        <div className="rounded-2xl bg-card p-5 shadow-sm ring-1 ring-border/30">
          <h2 className="mb-3 font-display text-sm font-bold text-foreground">Follow Us</h2>
          <div className="grid grid-cols-3 gap-2">
            {socials.map((s) => (
              <a key={s.name} href={s.url} target="_blank" rel="noopener noreferrer"
                className="flex flex-col items-center gap-2 rounded-xl bg-muted p-3 text-center transition-colors hover:bg-primary/10">
                <img src={s.icon} alt={s.name} className="h-6 w-6 dark:invert" />
                <span className="text-[10px] font-medium text-foreground">{s.name}</span>
              </a>
            ))}
          </div>
        </div>

        {/* App Features */}
        <div className="rounded-2xl bg-card p-5 shadow-sm ring-1 ring-border/30">
          <div className="flex items-center gap-2 mb-3">
            <BookOpen className="h-4 w-4 text-primary" />
            <h2 className="font-display text-sm font-bold text-foreground">App Features Guide</h2>
          </div>
          <div className="space-y-3">
            {features.map((f) => (
              <div key={f.title} className="rounded-xl bg-muted/50 p-3">
                <h3 className="text-xs font-semibold text-foreground">{f.title}</h3>
                <p className="text-[11px] text-muted-foreground mt-0.5">{f.desc}</p>
              </div>
            ))}
          </div>
        </div>

        {/* FAQ */}
        <div className="rounded-2xl bg-card p-5 shadow-sm ring-1 ring-border/30 space-y-3">
          <div className="flex items-center gap-2">
            <HelpCircle className="h-4 w-4 text-primary" />
            <h2 className="font-display text-sm font-bold text-foreground">Frequently Asked Questions</h2>
          </div>
          {faqs.map((faq) => (
            <details key={faq.q} className="group">
              <summary className="cursor-pointer text-sm font-medium text-foreground py-1">{faq.q}</summary>
              <p className="mt-1 text-xs text-muted-foreground leading-relaxed pl-2 border-l-2 border-primary/20">{faq.a}</p>
            </details>
          ))}
        </div>

        {/* Report */}
        <div className="rounded-2xl bg-card p-5 shadow-sm ring-1 ring-border/30">
          <h2 className="mb-2 font-display text-sm font-bold text-foreground">Report a Problem</h2>
          <p className="text-xs text-muted-foreground mb-3">Having trouble? Send us an email and we'll get back to you within 24 hours.</p>
          <button
            onClick={() => { window.location.href = `mailto:info@findfest.site?subject=${encodeURIComponent("FindFest Support Request")}&body=${encodeURIComponent("Hi FindFest Team,\n\nI need help with:\n\n[Describe your issue here]\n\nThank you!")}`; }}
            className="w-full rounded-xl bg-primary py-3 text-sm font-bold text-primary-foreground"
          >
            Email Support
          </button>
        </div>
      </div>
    </div>
  );
};

export default HelpSupportPage;
