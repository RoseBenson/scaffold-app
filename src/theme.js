// Colour themes: Paper (default), Slate (dark) and High contrast. The choice is kept in this browser only.
export const THEMES = { paper: "Paper (light, default)", slate: "Slate (dark)", contrast: "High contrast" };
const KEY = "scaffold.theme";
export const getTheme = () => { try { const t = localStorage.getItem(KEY); return t in THEMES ? t : "paper"; } catch { return "paper"; } };
export function setTheme(t) {
  if (!(t in THEMES)) t = "paper"; try { localStorage.setItem(KEY, t); } catch { /* storage blocked: the theme lasts for this visit */ }
  document.documentElement.dataset.theme = t;
  document.querySelector('meta[name="theme-color"]')?.setAttribute("content", { paper: "#faf6ee", slate: "#101826", contrast: "#ffffff" }[t]);
}
export const applyTheme = () => setTheme(getTheme());
