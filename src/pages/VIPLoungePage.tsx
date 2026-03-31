import { ArrowLeft, Crown, Check, Star } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { useToast } from "@/hooks/use-toast";

const tiers = [
  {
    name: "Bronze",
    price: "KSh 299/mo",
    color: "from-amber-700 to-amber-500",
    features: ["No ads on feed", "Priority event listings", "Bronze badge on profile", "Early access to trending events"],
  },
  {
    name: "Silver",
    price: "KSh 599/mo",
    color: "from-slate-500 to-slate-300",
    popular: true,
    features: ["Everything in Bronze", "Exclusive event invites", "Silver badge on profile", "Advanced event analytics", "Priority customer support"],
  },
  {
    name: "Gold",
    price: "KSh 999/mo",
    color: "from-yellow-600 to-yellow-400",
    features: ["Everything in Silver", "VIP event access", "Gold badge on profile", "Free event posting (unlimited)", "Personal event concierge", "Featured organizer status", "Custom event themes"],
  },
];

const VIPLoungePage = () => {
  const navigate = useNavigate();
  const { toast } = useToast();

  return (
    <div className="min-h-screen bg-background pb-24">
      <header className="flex items-center gap-3 px-4 py-4">
        <button onClick={() => navigate(-1)}><ArrowLeft className="h-5 w-5 text-foreground" /></button>
        <h1 className="font-display text-xl font-bold">Exclusive Events Lounge</h1>
      </header>

      <div className="px-4">
        <div className="mb-6 text-center">
          <Crown className="mx-auto h-12 w-12 text-primary" />
          <h2 className="mt-2 font-display text-2xl font-bold text-foreground">Go VIP</h2>
          <p className="mt-1 text-sm text-muted-foreground">Unlock premium features and exclusive event access</p>
        </div>

        <div className="space-y-4">
          {tiers.map((tier, i) => (
            <motion.div
              key={tier.name}
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.1 }}
              className={`relative overflow-hidden rounded-2xl bg-card p-5 shadow-sm ${tier.popular ? "ring-2 ring-primary" : "ring-1 ring-border"}`}
            >
              {tier.popular && (
                <span className="absolute right-3 top-3 flex items-center gap-1 rounded-full bg-primary px-2.5 py-0.5 text-[10px] font-bold text-primary-foreground">
                  <Star className="h-3 w-3" /> Popular
                </span>
              )}
              <div className={`mb-3 inline-block rounded-lg bg-gradient-to-r ${tier.color} px-3 py-1`}>
                <span className="text-xs font-bold text-white">{tier.name}</span>
              </div>
              <p className="font-display text-2xl font-bold text-foreground">{tier.price}</p>
              <div className="mt-3 space-y-2">
                {tier.features.map((f) => (
                  <div key={f} className="flex items-center gap-2">
                    <Check className="h-3.5 w-3.5 text-primary" />
                    <span className="text-xs text-muted-foreground">{f}</span>
                  </div>
                ))}
              </div>
              <button
                onClick={() => toast({ title: "Coming Soon!", description: `${tier.name} tier will be available soon. Stay tuned!` })}
                className={`mt-4 w-full rounded-xl py-3 text-sm font-bold transition-all active:scale-[0.98] ${
                  tier.popular
                    ? "bg-primary text-primary-foreground shadow-lg"
                    : "border border-border text-foreground hover:bg-muted"
                }`}
              >
                Subscribe to {tier.name}
              </button>
            </motion.div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default VIPLoungePage;
