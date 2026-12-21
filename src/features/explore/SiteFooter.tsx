// Site footer (Figma 78:8591). Every link goes to the live iNaturalist site in a new tab;
// hrefs match the live footer [OBSERVED 2026-12-21, https://www.inaturalist.org/pages/about].
// It sits below the full-height app, so it appears only when the person scrolls down.
import facebook from "../../assets/footer/facebook.svg";
import instagram from "../../assets/footer/instagram.svg";
import bluesky from "../../assets/footer/bluesky.svg";
import globe from "../../assets/footer/globe.svg";
import chevron from "../../assets/footer/chevron.svg";
import s from "./SiteFooter.module.css";

const INAT = "https://www.inaturalist.org";

const LINKS: Array<[string, string]> = [
  ["About", `${INAT}/pages/about`],
  ["Help", "https://help.inaturalist.org/"],
  ["Forum", "https://forum.inaturalist.org/"],
  ["Press", `${INAT}/pages/press`],
  ["Jobs", `${INAT}/pages/jobs`],
  ["Our Blog", `${INAT}/blog`],
  ["Community Guidelines", `${INAT}/pages/community+guidelines`],
  ["Terms of Use", `${INAT}/pages/terms`],
  ["Privacy", `${INAT}/pages/privacy`],
];

const SOCIAL: Array<{ name: string; href: string; icon: string; size: number; tone: string }> = [
  { name: "Facebook", href: "https://www.facebook.com/inaturalist/", icon: facebook, size: 21.6, tone: s.facebook! },
  { name: "Instagram", href: "https://instagram.com/inaturalistorg", icon: instagram, size: 18, tone: s.instagram! },
  { name: "Bluesky", href: "https://bsky.app/profile/inaturalist.bsky.social", icon: bluesky, size: 21.6, tone: s.bluesky! },
];

const NEW_TAB = <span className="visually-hidden"> (opens in a new tab)</span>;

function Ext({ href, className, children, label }: { href: string; className?: string; children: React.ReactNode; label?: string }) {
  return (
    <a href={href} className={className} target="_blank" rel="noopener noreferrer" aria-label={label ? `${label} (opens in a new tab)` : undefined}>
      {children}
      {!label && NEW_TAB}
    </a>
  );
}

export function SiteFooter() {
  return (
    <footer id="site-footer" tabIndex={-1} className={s.footer}>
      <div className={s.content}>
        <div className={s.row}>
          <nav aria-label="iNaturalist site">
            <ul className={s.links}>
              {LINKS.map(([label, href]) => (
                <li key={label}>
                  <Ext href={href} className={s.link}>
                    {label}
                  </Ext>
                </li>
              ))}
            </ul>
          </nav>
          <div className={s.actions}>
            <div className={s.support}>
              <Ext href={`${INAT}/donate`} className={`${s.cta} ${s.donate}`}>
                Donate
              </Ext>
              <Ext href="https://store.inaturalist.org/" className={`${s.cta} ${s.store}`}>
                Store
              </Ext>
            </div>
            <ul className={s.social} aria-label="iNaturalist on social media">
              {SOCIAL.map((x) => (
                <li key={x.name}>
                  <Ext href={x.href} className={`${s.socialLink} ${x.tone}`} label={`iNaturalist on ${x.name}`}>
                    <img src={x.icon} alt="" width={x.size} height={x.size} />
                  </Ext>
                </li>
              ))}
            </ul>
          </div>
        </div>
        <hr className={s.divider} />
        <div className={s.row}>
          <p className={s.credits}>
            Member of the{" "}
            <Ext href={`${INAT}/sites/network`} className={s.strong}>
              iNaturalist Network
            </Ext>
            <span className={s.sep} aria-hidden="true">
              |
            </span>
            Powered by{" "}
            <Ext href="https://github.com/inaturalist/inaturalist" className={s.strong}>
              iNaturalist open source software
            </Ext>
            <span className={s.sep} aria-hidden="true">
              |
            </span>
            Documentation for{" "}
            <Ext href={`${INAT}/pages/developers`} className={s.strong}>
              developers
            </Ext>
          </p>
          {/* Language switching is not part of this prototype: shown as drawn, not interactive. */}
          <p className={s.language}>
            <img src={globe} alt="" width={14.4} height={14.4} className={s.globe} />
            <span>English</span>
            <img src={chevron} alt="" width={7.2} height={5.4} />
            <span className="visually-hidden"> (language. This prototype is English only.)</span>
          </p>
        </div>
      </div>
    </footer>
  );
}
