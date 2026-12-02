import { useState } from "react";

type Theme = "light" | "dark";
const KEY = "astuteads-theme";

function current(): Theme {
  return document.documentElement.dataset.theme === "dark" ? "dark" : "light";
}

/** Light/dark switch. Light is the default; the choice is remembered in this browser. */
export function ThemeToggle() {
  const [theme, setTheme] = useState<Theme>(current);
  const next: Theme = theme === "dark" ? "light" : "dark";

  function toggle() {
    const root = document.documentElement;
    // Switch colors instantly: without this, each element's hover/press transitions would
    // cross-fade at its own pace and the page would briefly look half-switched.
    root.classList.add("theme-switching");
    if (next === "dark") root.dataset.theme = "dark";
    else delete root.dataset.theme;
    void root.offsetHeight; // apply the new colors while transitions are off
    requestAnimationFrame(() => root.classList.remove("theme-switching"));
    try {
      localStorage.setItem(KEY, next);
    } catch {
      /* storage unavailable: the theme still applies for this page view */
    }
    setTheme(next);
  }

  return (
    <button type="button" className="theme-toggle" onClick={toggle} aria-label={`Switch to ${next} theme`} title={`Switch to ${next} theme`}>
      <svg key={theme} viewBox="0 0 24 24" width="18" height="18" aria-hidden className="theme-icon">
        {theme === "dark" ? (
          // Moon: shown while dark is active.
          <path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z" fill="currentColor" />
        ) : (
          // Sun: shown while light is active.
          <g fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
            <circle cx="12" cy="12" r="4" fill="currentColor" stroke="none" />
            <path d="M12 2.5v2.2M12 19.3v2.2M2.5 12h2.2M19.3 12h2.2M5.3 5.3l1.6 1.6M17.1 17.1l1.6 1.6M5.3 18.7l1.6-1.6M17.1 6.9l1.6-1.6" />
          </g>
        )}
      </svg>
    </button>
  );
}
