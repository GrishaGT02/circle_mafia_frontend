// Utilities to create a persistent guest identity for demo/preview

export interface DemoGuest {
  user_id: string;
  username: string;
}

const STORAGE_KEY = "cm_demo_guest";

const randomId = () =>
  "guest-" + Math.random().toString(36).slice(2) + Date.now().toString(36);

export function getOrCreateDemoGuest(): DemoGuest {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) return JSON.parse(raw) as DemoGuest;
  } catch {}
  const guest: DemoGuest = {
    user_id: randomId(),
    username: "Guest" + Math.floor(Math.random() * 900 + 100),
  };
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(guest));
  } catch {}
  return guest;
}

export function resetDemoGuest() {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch {}
}

export function formatCountdown(totalSeconds: number): string {
  const s = Math.max(0, Math.floor(totalSeconds));
  const m = Math.floor(s / 60)
    .toString()
    .padStart(2, "0");
  const sec = (s % 60).toString().padStart(2, "0");
  return `${m}:${sec}`;
}
