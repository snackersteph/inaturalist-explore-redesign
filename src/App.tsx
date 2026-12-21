import { ChevronDown } from "lucide-react";
import { TooltipProvider } from "./components/Tooltip";
import { GlobalNav } from "./features/explore/GlobalNav";
import { FixtureBanner } from "./features/explore/shared";
import { SiteFooter } from "./features/explore/SiteFooter";
import { Discover } from "./features/explore/discover/Discover";
import { Research } from "./features/explore/research/Research";
import { useExploreUrl } from "./features/explore/urlState";

export function App() {
  const { filters, ui } = useExploreUrl();
  return (
    <TooltipProvider delayDuration={300}>
      <a className="skip-link" href="#main">
        Skip to search
      </a>
      <div className="app-frame">
        <GlobalNav filters={filters} />
        <FixtureBanner />
        <main id="main" tabIndex={-1}>
          {ui.ws === "research" ? <Research /> : <Discover />}
        </main>
        <button type="button" className="footer-peek" onClick={goToFooter}>
          Site links <ChevronDown size={12} aria-hidden="true" />
        </button>
      </div>
      <SiteFooter />
    </TooltipProvider>
  );
}

/** "Site links" tab: scrolls to the footer, which sits below the full-height app (Steph, 2026-12-21). */
function goToFooter() {
  const f = document.getElementById("site-footer");
  if (!f) return;
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  f.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "end" });
  f.focus({ preventScroll: true });
}
