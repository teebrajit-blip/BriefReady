"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { SAMPLES } from "@/lib/samples";
import {
  BrandMark,
  IconBookOpen,
  IconFileText,
  IconList,
  IconListChecks,
  IconMessageSquare,
  IconPlus,
  IconQuote,
  IconShield,
} from "./icons";
import type { Stage } from "./types";
import ThemeToggle from "./ThemeToggle";

export type SidebarTarget = Stage;

type WorkspaceNav = {
  /** Which section is currently in view. */
  active: Stage;
  pointsCount: number;
  questionsCount: number;
  checklistCount: number;
  onJump: (target: Stage) => void;
  onNewBrief: () => void;
};

type Props = {
  active: "new" | "samples" | "workspace";
  workspace?: WorkspaceNav;
};

/**
 * Left navigation rail on desktop widths. On smaller screens the same links
 * live in the compact top bar (MobileHeader) and the stage tabs instead.
 */
export default function AppSidebar({ active, workspace }: Props) {
  const newActive = active === "new";
  const samplesActive = active === "samples";

  const thisBrief: { id: Stage; label: string; icon: ReactNode; count?: number }[] = [
    { id: "request", label: "Request", icon: <IconQuote size={17} /> },
    { id: "points", label: "Points", icon: <IconList size={17} />, count: workspace?.pointsCount },
    { id: "brief", label: "Brief", icon: <IconFileText size={17} /> },
    {
      id: "questions",
      label: "Questions",
      icon: <IconMessageSquare size={17} />,
      count: workspace?.questionsCount,
    },
    {
      id: "checklist",
      label: "Checklist",
      icon: <IconListChecks size={17} />,
      count: workspace?.checklistCount,
    },
  ];

  return (
    <aside className="app-sidebar" aria-label="Primary">
      <div className="sidebar-top">
        <Link href="/" className="brand" aria-label="BriefReady home">
          <BrandMark size={32} />
          <span className="brand-text">
            <span className="brand-name">BriefReady</span>
            <span className="brand-sub">Honest client briefs</span>
          </span>
        </Link>
      </div>

      <nav className="sidebar-nav" aria-label="Workspace">
        <p className="side-label">Workspace</p>
        {workspace ? (
          <button type="button" className="side-link" onClick={workspace.onNewBrief}>
            <IconPlus size={17} />
            <span>New brief</span>
          </button>
        ) : (
          <Link
            href="/"
            className={`side-link${newActive ? " is-active" : ""}`}
            aria-current={newActive ? "page" : undefined}
          >
            <IconPlus size={17} />
            <span>New brief</span>
          </Link>
        )}
        <Link
          href="/samples"
          className={`side-link${samplesActive ? " is-active" : ""}`}
          aria-current={samplesActive ? "page" : undefined}
        >
          <IconBookOpen size={17} />
          <span>Test notebook</span>
          <span className="side-count">{SAMPLES.length}</span>
        </Link>
      </nav>

      {workspace ? (
        <nav className="sidebar-nav" aria-label="This brief">
          <p className="side-label">This brief</p>
          {thisBrief.map((entry) => (
            <button
              key={entry.id}
              type="button"
              className={`side-link${workspace.active === entry.id ? " is-active" : ""}`}
              aria-current={workspace.active === entry.id ? "true" : undefined}
              onClick={() => workspace.onJump(entry.id)}
            >
              {entry.icon}
              <span>{entry.label}</span>
              {entry.count !== undefined ? <span className="side-count">{entry.count}</span> : null}
            </button>
          ))}
        </nav>
      ) : null}

      <div className="sidebar-foot">
        <ThemeToggle variant="sidebar" />
        <div className="sidebar-note">
          <p className="sidebar-note-title">
            <IconShield size={15} />
            Verified, not guessed
          </p>
          <p>
            Every Confirmed point comes with a verified quote checked by code.
            Live AI processing is handled securely on the server through Google Gemini.
          </p>
        </div>
      </div>
    </aside>
  );
}

