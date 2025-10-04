const DEMO_FLAG_KEY = "cm_demo_seen_v1";

export const shouldShowDemo = (): boolean => {
  try {
    // Возможность форсировать демо через query (?demo=1)
    const params = new URLSearchParams(window.location.search);
    if (params.get("demo") === "1") return true;
    return localStorage.getItem(DEMO_FLAG_KEY) !== "1";
  } catch {
    return false;
  }
};

export const markDemoSeen = (): void => {
  try {
    localStorage.setItem(DEMO_FLAG_KEY, "1");
  } catch {
    // ignore
  }
};

export const resetDemoFlag = (): void => {
  try {
    localStorage.removeItem(DEMO_FLAG_KEY);
  } catch {
    // ignore
  }
};

export default { shouldShowDemo, markDemoSeen, resetDemoFlag };
