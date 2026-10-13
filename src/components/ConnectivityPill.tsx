import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { connectivity, useConnectivity, type SimMode } from "@/lib/connectivity";
import { flushQueue } from "@/lib/syncEngine";
import { Cloud, Radio, WifiOff, RefreshCw } from "lucide-react";
import { cn } from "@/lib/utils";

const META = {
  online: { label: "Online", Icon: Cloud, dot: "bg-[hsl(var(--brand-cyan))]" },
  mesh: { label: "Nearby", Icon: Radio, dot: "bg-primary" },
  offline: { label: "Offline", Icon: WifiOff, dot: "bg-muted-foreground" },
} as const;

const OPTIONS: { mode: SimMode; title: string; desc: string }[] = [
  { mode: "auto", title: "Online (real network)", desc: "Sync with the global cloud" },
  { mode: "mesh", title: "Nearby mesh", desc: "Simulate Bluetooth / Wi-Fi peers" },
  { mode: "offline", title: "Offline node", desc: "Airplane mode — local only" },
];

export default function ConnectivityPill() {
  const c = useConnectivity();
  const m = META[c.status];
  return (
    <Popover>
      <PopoverTrigger asChild>
        <button aria-label="Connection status" className="flex items-center gap-1.5 rounded-full border border-border bg-muted/60 px-2.5 py-1 text-[11px] font-semibold text-foreground active:scale-95">
          <span className={cn("h-2 w-2 rounded-full", m.dot, c.status !== "offline" && "animate-pulse")} />
          {m.label}
          {c.status === "mesh" && <span className="text-muted-foreground">· {c.peers.length}</span>}
          {c.pending > 0 && <span className="rounded-full bg-primary px-1.5 text-[10px] text-primary-foreground">{c.pending}</span>}
        </button>
      </PopoverTrigger>
      <PopoverContent align="center" className="w-72 p-3">
        <p className="mb-2 text-xs font-semibold text-muted-foreground">Connection</p>
        <div className="space-y-1">
          {OPTIONS.map((o) => (
            <button key={o.mode} onClick={() => connectivity.setSim(o.mode)}
              className={cn("w-full rounded-lg border px-3 py-2 text-left", c.sim === o.mode ? "border-primary bg-primary/10" : "border-border hover:bg-muted")}>
              <p className="text-sm font-semibold text-foreground">{o.title}</p>
              <p className="text-xs text-muted-foreground">{o.desc}</p>
            </button>
          ))}
        </div>
        {c.status === "mesh" && (
          <div className="mt-3 space-y-1">
            <p className="text-xs font-semibold text-muted-foreground">Nearby peers</p>
            {c.peers.map((p) => (
              <div key={p.id} className="flex justify-between text-xs text-foreground">
                <span>{p.name}{p.is_supernode && " ⚡"}</span><span className="text-muted-foreground">{p.rssi} dBm</span>
              </div>
            ))}
          </div>
        )}
        <div className="mt-3 flex items-center justify-between border-t border-border pt-2 text-xs text-muted-foreground">
          <span>{c.pending} waiting to sync</span>
          <button disabled={!c.cloud || c.pending === 0} onClick={() => flushQueue()} className="flex items-center gap-1 font-semibold text-primary disabled:opacity-40">
            <RefreshCw className="h-3 w-3" /> Sync now
          </button>
        </div>
      </PopoverContent>
    </Popover>
  );
}
