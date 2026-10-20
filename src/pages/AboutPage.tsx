import { ArrowLeft, Shield, FileText } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useState } from "react";

type Tab = "about" | "privacy" | "terms";

const AboutPage = () => {
  const navigate = useNavigate();
  const [tab, setTab] = useState<Tab>("about");

  return (
    <div className="min-h-screen bg-background pb-24">
      <header className="flex items-center gap-3 px-4 py-4">
        <button onClick={() => navigate(-1)}><ArrowLeft className="h-5 w-5 text-foreground" /></button>
        <h1 className="font-display text-xl font-bold">About FindFest</h1>
      </header>

      {/* Tab switcher */}
      <div className="flex gap-1 px-4 mb-4">
        {([["about", "About"], ["privacy", "Privacy"], ["terms", "Terms"]] as [Tab, string][]).map(([key, label]) => (
          <button
            key={key}
            onClick={() => setTab(key)}
            className={`flex-1 rounded-lg py-2 text-xs font-semibold transition-colors ${tab === key ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground"}`}
          >
            {label}
          </button>
        ))}
      </div>

      <div className="px-4">
        {tab === "about" && (
          <div className="rounded-xl bg-card p-4 shadow-sm space-y-4">
            <h2 className="font-display text-lg font-bold text-foreground">Welcome to FindFest 🎉</h2>
            <p className="text-sm leading-relaxed text-muted-foreground">
              FindFest is Kenya's premier event discovery platform, built to connect communities through shared experiences. Whether you're looking for music festivals, tech meetups, church gatherings, birthday parties, or sports events — FindFest makes it easy to find what's happening near you.
            </p>
            <p className="text-sm leading-relaxed text-muted-foreground">
              Our mission is to make every moment count. We believe that great events bring people together, create lasting memories, and strengthen communities. FindFest empowers event organizers to reach wider audiences while giving attendees the tools to discover, save, and attend events effortlessly.
            </p>
            <p className="text-sm leading-relaxed text-muted-foreground">
              With features like real-time event tracking, AI-powered recommendations, interactive maps, social sharing, and a vibrant community of event-goers, FindFest is more than just an app — it's your gateway to unforgettable experiences.
            </p>
            <p className="text-sm leading-relaxed text-muted-foreground">
              Founded with a passion for bringing people together, FindFest is proudly built in Kenya for the world. Join thousands of users who are already discovering amazing events every day.
            </p>
            <div className="rounded-lg bg-muted p-3">
              <p className="text-xs text-muted-foreground">Version 1.0.0</p>
              <p className="text-xs text-muted-foreground">© 2025 FindFest. All rights reserved.</p>
              <p className="text-xs text-muted-foreground">Contact: info@findfest.site | 0715612501</p>
            </div>
          </div>
        )}

        {tab === "privacy" && (
          <div className="rounded-xl bg-card p-4 shadow-sm space-y-3">
            <div className="flex items-center gap-2">
              <Shield className="h-5 w-5 text-primary" />
              <h2 className="font-display text-lg font-bold text-foreground">Privacy Policy</h2>
            </div>
            <p className="text-xs text-muted-foreground">Last updated: March 2025</p>
            {[
              { title: "1. Information We Collect", body: "We collect information you provide directly, including your name, email address, phone number, profile photo, and event preferences. We also collect usage data such as events viewed, saved, and attended to improve your experience." },
              { title: "2. How We Use Your Information", body: "Your information is used to personalize your event feed, send relevant notifications, process event postings, facilitate communication between attendees and organizers, and improve our services. We never sell your personal data to third parties." },
              { title: "3. Data Storage & Security", body: "Your data is stored securely using industry-standard encryption on Supabase cloud infrastructure. We implement row-level security policies to ensure users can only access their own data. Passwords are hashed and never stored in plain text." },
              { title: "4. Sharing & Disclosure", body: "We only share your information with your consent, to comply with legal obligations, or to protect the rights and safety of our users. Event organizers can see the names of attendees who RSVP to their events." },
              { title: "5. Your Rights", body: "You have the right to access, update, or delete your personal information at any time through your profile settings. You can also request a complete data export by contacting our support team." },
              { title: "6. Cookies & Analytics", body: "We use local storage to save your preferences (theme, data saver mode). We do not use third-party tracking cookies. Anonymous usage analytics help us understand how to improve the app." },
              { title: "7. Children's Privacy", body: "FindFest is not intended for children under 13. We do not knowingly collect personal information from children. If we discover such data has been collected, we will delete it immediately." },
              { title: "8. Changes to This Policy", body: "We may update this privacy policy from time to time. Significant changes will be communicated through the app. Continued use of FindFest constitutes acceptance of the updated policy." },
            ].map((section) => (
              <div key={section.title}>
                <h3 className="text-sm font-semibold text-foreground">{section.title}</h3>
                <p className="text-xs leading-relaxed text-muted-foreground">{section.body}</p>
              </div>
            ))}
          </div>
        )}

        {tab === "terms" && (
          <div className="rounded-xl bg-card p-4 shadow-sm space-y-3">
            <div className="flex items-center gap-2">
              <FileText className="h-5 w-5 text-primary" />
              <h2 className="font-display text-lg font-bold text-foreground">Terms of Service</h2>
            </div>
            <p className="text-xs text-muted-foreground">Last updated: March 2025</p>
            {[
              { title: "1. Acceptance of Terms", body: "By accessing or using FindFest, you agree to be bound by these Terms of Service. If you do not agree to all terms, you may not use the service. These terms apply to all users, including event organizers and attendees." },
              { title: "2. Account Registration", body: "You must provide accurate and complete information when creating an account. You are responsible for maintaining the security of your account credentials. You must be at least 13 years old to create an account." },
              { title: "3. Event Posting", body: "Event organizers must ensure all event information is accurate, truthful, and not misleading. Events that promote illegal activities, hate speech, or violence are strictly prohibited. FindFest reserves the right to remove any event without notice. A non-refundable posting fee of KSh 50 applies." },
              { title: "4. User Conduct", body: "Users must not harass, abuse, or threaten other users. Spam, fraudulent activity, and impersonation are prohibited. Users must not attempt to circumvent security measures or access other users' accounts." },
              { title: "5. Content Ownership", body: "You retain ownership of content you post on FindFest. By posting, you grant FindFest a non-exclusive, royalty-free license to display and distribute your content within the platform. You must not post content that infringes on others' intellectual property rights." },
              { title: "6. Limitation of Liability", body: "FindFest is provided 'as is' without warranties. We are not responsible for the accuracy of event information posted by organizers. We are not liable for any damages arising from your use of the service or attendance at events discovered through FindFest." },
              { title: "7. Termination", body: "We may suspend or terminate your account at any time for violations of these terms. You may delete your account at any time through your profile settings. Upon termination, your data will be handled according to our Privacy Policy." },
              { title: "8. Dispute Resolution", body: "Any disputes arising from these terms shall be governed by the laws of Kenya. Users agree to attempt to resolve disputes through direct communication before pursuing legal action." },
              { title: "9. Modifications", body: "FindFest reserves the right to modify these terms at any time. Continued use of the service after changes constitutes acceptance of the new terms. Major changes will be communicated through in-app notifications." },
            ].map((section) => (
              <div key={section.title}>
                <h3 className="text-sm font-semibold text-foreground">{section.title}</h3>
                <p className="text-xs leading-relaxed text-muted-foreground">{section.body}</p>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default AboutPage;
