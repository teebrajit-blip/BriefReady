"use client";

import { useEffect, useState } from "react";
import { IconMoon, IconSun } from "./icons";

export type Theme = "light" | "dark";

const THEME_STORAGE_KEY = "briefready:theme";

function readInitialTheme(): Theme {
  if (typeof document === "undefined") return "light";
  const attr = document.documentElement.dataset.theme;
  if (attr === "dark" || attr === "light") return attr;
  try {
    const saved = window.localStorage.getItem(THEME_STORAGE_KEY);
    if (saved === "dark" || saved === "light") return saved;
  } catch {
    // Ignore storage errors (private mode, blocked storage).
  }
  return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}

function applyTheme(theme: Theme) {
  document.documentElement.dataset.theme = theme;
  try {
    window.localStorage.setItem(THEME_STORAGE_KEY, theme);
  } catch {
    // Ignore storage errors; the theme still applies for this session.
  }
}

type Props = {
  /** "sidebar" shows a full-width label button; "compact" fits in top bars. */
  variant?: "sidebar" | "compact";
};

export default function ThemeToggle({ variant = "compact" }: Props) {
  const [theme, setTheme] = useState<Theme>("light");
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    const current = readInitialTheme();
    document.documentElement.dataset.theme = current;
    // Sync from external DOM/localStorage state once on mount.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setTheme(current);
    setMounted(true);
  }, []);

  function toggle() {
    const next: Theme = theme === "dark" ? "light" : "dark";
    setTheme(next);
    applyTheme(next);
  }

  const isDark = mounted && theme === "dark";
  const label = isDark ? "Light mode" : "Dark mode";
  const ariaLabel = isDark ? "Switch to light theme" : "Switch to dark theme";

  return (
    <button
      type="button"
      className={variant === "sidebar" ? "theme-toggle theme-toggle-sidebar" : "theme-toggle theme-toggle-compact"}
      onClick={toggle}
      aria-label={ariaLabel}
      aria-pressed={isDark}
      title={ariaLabel}
    >
      {isDark ? <IconSun size={15} /> : <IconMoon size={15} />}
      <span>{variant === "sidebar" ? label : isDark ? "Light" : "Dark"}</span>
    </button>
  );
}

