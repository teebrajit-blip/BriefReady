import Link from "next/link";
import { BrandMark } from "./icons";
import ThemeToggle from "./ThemeToggle";

export default function SiteHeader() {
  return (
    <header className="site-header">
      <div className="shell header-inner">
        <Link href="/" className="brand" aria-label="BriefReady home">
          <BrandMark size={30} />
          <span className="brand-name">BriefReady</span>
        </Link>
        <p className="header-tagline">Every Confirmed point comes from the client&apos;s own words.</p>
        <nav className="header-nav" aria-label="Main">
          <Link href="/samples" className="nav-link">
            Test notebook
          </Link>
          <ThemeToggle variant="compact" />
        </nav>
      </div>
    </header>
  );
}

