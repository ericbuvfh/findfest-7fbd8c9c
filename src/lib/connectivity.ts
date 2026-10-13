import { useSyncExternalStore } from "react";

// "auto" follows the real network; others are simulated for testing.
export type SimMode = "auto" | "offline" | "mesh";
export type NetStatus = "online" | "mesh" | "offline";

export interface Peer { id: string; name: string; rssi: number; is_supernode: boolean }

const MOCK_PEERS: Peer[] = [
  { id: "p1", name: "Amani's phone", rssi: -48, is_supernode: false },
  { id: "p2", name: "Venue Supernode", rssi: -60, is_supernode: true },
  { id: "p3", name: "Wanjiru", rssi: -72, is_supernode: false },
];

let sim: SimMode = (localStorage.getItem("net-sim-mode") as SimMode) || "auto";
let browserOnline = typeof navigator !== "undefined" ? navigator.onLine : true;
let pending = 0;
const listeners = new Set<() => void>();
let snapshot = compute();

function compute() {
  const status: NetStatus = sim === "offline" ? "offline" : sim === "mesh" ? "mesh" : browserOnline ? "online" : "offline";
  return { sim, status, peers: status === "mesh" ? MOCK_PEERS : [], pending, cloud: status === "online" };
}
function emit() { snapshot = compute(); listeners.forEach((l) => l()); }

if (typeof window !== "undefined") {
  window.addEventListener("online", () => { browserOnline = true; emit(); });
  window.addEventListener("offline", () => { browserOnline = false; emit(); });
}

export const connectivity = {
  get: () => snapshot,
  isCloud: () => snapshot.cloud,
  setSim(mode: SimMode) { sim = mode; localStorage.setItem("net-sim-mode", mode); emit(); },
  setPending(n: number) { if (n !== pending) { pending = n; emit(); } },
  subscribe(l: () => void) { listeners.add(l); return () => listeners.delete(l); },
};

export const useConnectivity = () => useSyncExternalStore(connectivity.subscribe, connectivity.get);
