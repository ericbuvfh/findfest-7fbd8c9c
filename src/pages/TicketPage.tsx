import { ArrowLeft, Ticket, CheckCircle2, QrCode } from "lucide-react";
import { useNavigate, useParams } from "react-router-dom";
import { useState } from "react";
import { motion } from "framer-motion";
import { useEvent } from "@/hooks/useEvents";
import { useAuth } from "@/contexts/AuthContext";
import { events as mockEvents } from "@/data/events";

type TicketStep = "view" | "checkout" | "confirmed";

const TicketPage = () => {
  const navigate = useNavigate();
  const { id } = useParams();
  const { user } = useAuth();
  const { data: dbEvent } = useEvent(id || "");
  const [step, setStep] = useState<TicketStep>("view");
  const [quantity, setQuantity] = useState(1);

  const mockEvent = mockEvents.find((e) => e.id === id);
  const event = dbEvent
    ? { title: dbEvent.title, price: dbEvent.price || "Free", date: dbEvent.date, time: dbEvent.time, location: dbEvent.location, image: dbEvent.image_url || mockEvents[0].image }
    : mockEvent
    ? { title: mockEvent.title, price: mockEvent.price, date: mockEvent.date, time: mockEvent.time, location: mockEvent.location, image: mockEvent.image }
    : null;

  if (!event) return <div className="flex h-screen items-center justify-center"><p className="text-muted-foreground">Event not found</p></div>;

  const isFree = !event.price || event.price === "Free" || event.price === "free";
  const priceNum = isFree ? 0 : parseInt(event.price.replace(/[^0-9]/g, "")) || 0;
  const total = priceNum * quantity;

  if (step === "confirmed") {
    return (
      <div className="min-h-screen bg-background flex flex-col items-center justify-center px-6 text-center">
        <motion.div initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ type: "spring" }}>
          <CheckCircle2 className="mx-auto h-16 w-16 text-primary" />
        </motion.div>
        <h1 className="mt-4 font-display text-2xl font-bold text-foreground">Ticket Confirmed!</h1>
        <p className="mt-2 text-sm text-muted-foreground">Your ticket for <span className="font-semibold text-foreground">{event.title}</span> has been saved to your profile.</p>
        <div className="mt-6 rounded-2xl bg-card p-6 shadow-sm ring-1 ring-border/30 w-full max-w-sm">
          <QrCode className="mx-auto h-24 w-24 text-muted-foreground/30" />
          <p className="mt-2 text-[10px] text-muted-foreground">Show this at the venue</p>
          <div className="mt-4 space-y-1 text-left">
            <p className="text-xs text-muted-foreground">Event: <span className="font-medium text-foreground">{event.title}</span></p>
            <p className="text-xs text-muted-foreground">Date: <span className="font-medium text-foreground">{event.date}</span></p>
            <p className="text-xs text-muted-foreground">Qty: <span className="font-medium text-foreground">{quantity}</span></p>
          </div>
        </div>
        <div className="mt-6 flex gap-3 w-full max-w-sm">
          <button onClick={() => navigate("/profile")} className="flex-1 rounded-xl bg-primary py-3 text-sm font-bold text-primary-foreground">View in Profile</button>
          <button onClick={() => navigate("/")} className="flex-1 rounded-xl border border-border py-3 text-sm font-medium text-foreground">Home</button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background pb-24">
      <header className="flex items-center gap-3 px-4 py-4">
        <button onClick={() => step === "checkout" ? setStep("view") : navigate(-1)}><ArrowLeft className="h-5 w-5 text-foreground" /></button>
        <h1 className="font-display text-lg font-bold">{step === "checkout" ? "Checkout" : "Get Ticket"}</h1>
      </header>

      {step === "view" && (
        <div className="px-4 space-y-4">
          <div className="overflow-hidden rounded-2xl bg-card shadow-sm ring-1 ring-border/30">
            <img src={event.image} alt={event.title} className="h-40 w-full object-cover" />
            <div className="p-4">
              <h2 className="font-display text-lg font-bold text-foreground">{event.title}</h2>
              <p className="mt-1 text-xs text-muted-foreground">{event.date} · {event.time} · {event.location}</p>
              <div className="mt-3 flex items-center gap-2">
                <Ticket className="h-4 w-4 text-primary" />
                <span className="font-display text-lg font-bold text-primary">{isFree ? "FREE" : `KSh ${priceNum}`}</span>
                <span className="text-xs text-muted-foreground">per ticket</span>
              </div>
            </div>
          </div>

          {!isFree && (
            <div className="flex items-center justify-between rounded-xl bg-card p-4 ring-1 ring-border/30">
              <span className="text-sm font-medium text-foreground">Quantity</span>
              <div className="flex items-center gap-3">
                <button onClick={() => setQuantity(Math.max(1, quantity - 1))} className="flex h-8 w-8 items-center justify-center rounded-full bg-muted text-foreground font-bold">-</button>
                <span className="w-6 text-center font-bold">{quantity}</span>
                <button onClick={() => setQuantity(Math.min(10, quantity + 1))} className="flex h-8 w-8 items-center justify-center rounded-full bg-muted text-foreground font-bold">+</button>
              </div>
            </div>
          )}

          <div className="rounded-xl bg-card p-4 ring-1 ring-border/30 space-y-2">
            <div className="flex justify-between text-sm"><span className="text-muted-foreground">Subtotal</span><span className="font-medium">{isFree ? "Free" : `KSh ${total}`}</span></div>
            <div className="flex justify-between text-sm"><span className="text-muted-foreground">Service fee</span><span className="font-medium">{isFree ? "Free" : "KSh 0"}</span></div>
            <div className="border-t border-border pt-2 flex justify-between text-sm font-bold"><span>Total</span><span className="text-primary">{isFree ? "Free" : `KSh ${total}`}</span></div>
          </div>

          <button onClick={() => setStep("checkout")} className="w-full rounded-xl bg-primary py-3.5 font-display text-sm font-bold text-primary-foreground shadow-lg">
            {isFree ? "Get Free Ticket" : `Proceed to Checkout — KSh ${total}`}
          </button>
        </div>
      )}

      {step === "checkout" && (
        <div className="px-4 space-y-4">
          <div className="rounded-xl bg-card p-4 ring-1 ring-border/30">
            <h3 className="text-sm font-bold text-foreground mb-3">Order Summary</h3>
            <div className="flex items-center gap-3">
              <img src={event.image} alt="" className="h-12 w-12 rounded-lg object-cover" />
              <div className="flex-1 min-w-0">
                <p className="text-sm font-semibold text-foreground truncate">{event.title}</p>
                <p className="text-[10px] text-muted-foreground">{quantity}x ticket · {event.date}</p>
              </div>
              <span className="text-sm font-bold text-primary">{isFree ? "Free" : `KSh ${total}`}</span>
            </div>
          </div>

          {!isFree && (
            <div className="rounded-xl bg-card p-4 ring-1 ring-border/30 space-y-3">
              <h3 className="text-sm font-bold text-foreground">Payment Method</h3>
              <div className="flex gap-2">
                {["M-Pesa", "Card", "PayPal"].map((m) => (
                  <button key={m} className="flex-1 rounded-xl border border-border py-3 text-xs font-medium text-foreground hover:border-primary hover:bg-primary/5">{m}</button>
                ))}
              </div>
            </div>
          )}

          <button onClick={() => setStep("confirmed")} className="w-full rounded-xl bg-primary py-3.5 font-display text-sm font-bold text-primary-foreground shadow-lg">
            {isFree ? "Confirm Free Ticket" : `Pay KSh ${total}`}
          </button>
        </div>
      )}
    </div>
  );
};

export default TicketPage;
