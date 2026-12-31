"use client";

import Link from "next/link";
import { BrandMark, IconBookOpen, IconPlus } from "./icons";
import ThemeToggle from "./ThemeToggle";

type Props = {
  active: "new" | "samples" | "workspace";
  /** In the review workspace this leaves the workspace without reloading the page. */
  onNewBrief?: () => void;
};

/** Compact top bar shown below 1280 px, where the desktop sidebar is hidden. */
export default function MobileHeader({ active, onNewBrief }: Props) {
  return (
    <header className="mobile-header">
      <Link href="/" className="brand" aria-label="BriefReady home">
        <BrandMark size={28} />
        <span className="brand-name">BriefReady</span>
      </Link>
      <nav className="mobile-nav" aria-label="Main">
        {onNewBrief ? (
          <button type="button" className="mobile-link" onClick={onNewBrief}>
            <IconPlus size={15} />
            New brief
          </button>
        ) : (
          <Link
            href="/"
            className={`mobile-link${active === "new" ? " is-active" : ""}`}
            aria-current={active === "new" ? "page" : undefined}
          >
            <IconPlus size={15} />
            New brief
          </Link>
        )}
        <Link
          href="/samples"
          className={`mobile-link${active === "samples" ? " is-active" : ""}`}
          aria-current={active === "samples" ? "page" : undefined}
        >
          <IconBookOpen size={15} />
          Test notebook
        </Link>
        <ThemeToggle variant="compact" />
      </nav>
    </header>
  );
}

