import { ArrowLeft, Phone, Mail, ExternalLink } from "lucide-react";
import { useNavigate } from "react-router-dom";

const socials = [
  { name: "Facebook", url: "https://facebook.com/findfest" },
  { name: "Instagram", url: "https://instagram.com/findfest" },
  { name: "X (Twitter)", url: "https://x.com/findfest" },
  { name: "Reddit", url: "https://reddit.com/r/findfest" },
  { name: "TikTok", url: "https://tiktok.com/@findfest" },
  { name: "YouTube", url: "https://youtube.com/@findfest" },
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
        <div className="rounded-xl bg-card p-4 shadow-sm space-y-3">
          <h2 className="font-display text-sm font-bold text-foreground">Contact Us</h2>
          <a href="tel:0715612501" className="flex items-center gap-3 text-sm text-foreground">
            <Phone className="h-4 w-4 text-primary" />
            <span>0715612501</span>
          </a>
          <a href="mailto:info@findfest.site" className="flex items-center gap-3 text-sm text-foreground">
            <Mail className="h-4 w-4 text-primary" />
            <span>info@findfest.site</span>
          </a>
        </div>

        {/* Follow Us */}
        <div className="rounded-xl bg-card p-4 shadow-sm">
          <h2 className="mb-3 font-display text-sm font-bold text-foreground">Follow Us</h2>
          <div className="grid grid-cols-2 gap-2">
            {socials.map((s) => (
              <a
                key={s.name}
                href={s.url}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-2 rounded-lg bg-muted p-3 text-xs font-medium text-foreground transition-colors hover:bg-primary/10"
              >
                <ExternalLink className="h-3.5 w-3.5 text-primary" />
                {s.name}
              </a>
            ))}
          </div>
        </div>

        {/* FAQ */}
        <div className="rounded-xl bg-card p-4 shadow-sm space-y-3">
          <h2 className="font-display text-sm font-bold text-foreground">Frequently Asked Questions</h2>
          {[
            { q: "How do I post an event?", a: "Tap the Post button, fill in your event details, accept terms, and submit. Events are reviewed by AI before publishing." },
            { q: "Is FindFest free?", a: "Browsing and discovering events is completely free. Posting events requires a small fee of KSh 50." },
            { q: "How do I reset my password?", a: "Go to Sign In, tap 'Forgot Password', and follow the security question recovery flow." },
            { q: "Can I delete my event?", a: "Yes! Go to your profile, tap on your event, and use the delete option. Note: this action cannot be undone." },
            { q: "How do I contact an organizer?", a: "On any event page, tap 'Contact Organizer' to send them an email directly." },
          ].map((faq) => (
            <details key={faq.q} className="group">
              <summary className="cursor-pointer text-sm font-medium text-foreground">{faq.q}</summary>
              <p className="mt-1 text-xs text-muted-foreground leading-relaxed">{faq.a}</p>
            </details>
          ))}
        </div>

        {/* Report */}
        <div className="rounded-xl bg-card p-4 shadow-sm">
          <h2 className="mb-2 font-display text-sm font-bold text-foreground">Report a Problem</h2>
          <p className="text-xs text-muted-foreground mb-3">Having trouble? Send us an email describing the issue and we'll get back to you within 24 hours.</p>
          <button
            onClick={() => {
              window.location.href = `mailto:info@findfest.site?subject=${encodeURIComponent("FindFest Support Request")}&body=${encodeURIComponent("Hi FindFest Team,\n\nI need help with:\n\n[Describe your issue here]\n\nThank you!")}`;
            }}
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
