import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
  display: "swap",
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "BriefReady — Turn raw client input into actionable requirements",
    template: "%s · BriefReady",
  },
  description:
    "Paste a client's project request and instantly generate an editable brief that links every Confirmed requirement to a verified quote, flags ambiguous statements as Unclear, and identifies missing information through a standardized checklist.",
  applicationName: "BriefReady",
};

export const viewport: Viewport = {
  themeColor: "#ffffff",
  width: "device-width",
  initialScale: 1,
};

const THEME_INIT_SCRIPT = `(function(){try{var s=localStorage.getItem("briefready:theme");var t=(s==="dark"||s==="light")?s:(window.matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light");document.documentElement.dataset.theme=t;}catch(e){}})();`;

/**
 * Browser extensions (Bitdefender is a common one) add attributes such as
 * `bis_skin_checked` and `bis_register` to the server-rendered HTML before
 * React hydrates. React then reports a hydration attribute mismatch even
 * though the app's own markup is identical on server and client.
 *
 * Strip just those known injected attributes as they appear, until shortly
 * after page load, so hydration sees the markup the server actually sent.
 * This does not suppress hydration warnings or hide real mismatches.
 */
const EXTENSION_ATTR_CLEANUP_SCRIPT = `(function(){var attrs=["bis_skin_checked","bis_register"];function clean(el){if(!el||el.nodeType!==1)return;for(var i=0;i<attrs.length;i++){if(el.hasAttribute(attrs[i]))el.removeAttribute(attrs[i]);}}function cleanTree(root){if(!root||root.nodeType!==1)return;clean(root);if(root.querySelectorAll){var found=root.querySelectorAll("[bis_skin_checked],[bis_register]");for(var i=0;i<found.length;i++)clean(found[i]);}}var observer=new MutationObserver(function(mutations){for(var i=0;i<mutations.length;i++){var m=mutations[i];if(m.type==="attributes")clean(m.target);else{for(var j=0;j<m.addedNodes.length;j++)cleanTree(m.addedNodes[j]);}}});observer.observe(document.documentElement,{subtree:true,childList:true,attributes:true,attributeFilter:attrs});document.addEventListener("DOMContentLoaded",function(){cleanTree(document.documentElement);});window.addEventListener("load",function(){cleanTree(document.documentElement);window.setTimeout(function(){observer.disconnect();},2000);});})();`;

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable}`}
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
        <script dangerouslySetInnerHTML={{ __html: EXTENSION_ATTR_CLEANUP_SCRIPT }} />
      </head>
      <body suppressHydrationWarning>
        <a href="#main" className="skip-link">
          Skip to content
        </a>
        {children}
      </body>
    </html>
  );
}

