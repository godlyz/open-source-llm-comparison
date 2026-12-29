"use client";

import Link from "next/link";
import { useState } from "react";
import { usePathname } from "next/navigation";
import { siteConfig as config, type SiteConfig } from "@/lib/site-config";
import { uiStringsFor } from "@/lib/ui-strings";
import { AccountArea } from "@/components/AccountArea";

const t = uiStringsFor("en");

function navProps(href: string, current: string) {
  const here = href === "/" ? current === "/" : current === href || current.startsWith(href);
  return here ? { "aria-current": "page" as const } : {};
}

function Brand({ small }: { small?: boolean }) {
  return (
    <Link href="/" className="lc-brand" aria-label={config.brandName}>
      {config.brandLogo ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={config.brandLogo} alt="" width={small ? 28 : 32} height={small ? 28 : 32} className="lc-brand-mark" />
      ) : null}
      <span className="lc-brand-name">{config.brandName}</span>
    </Link>
  );
}

export function SiteHeader({ config: _cfg, currentPath, language }: { config?: SiteConfig; currentPath?: string; language?: string }) {
  const fromHook = usePathname() ?? "/";
  const [open, setOpen] = useState(false);
  const pathname = currentPath ?? fromHook;
  const links = (config.nav ?? []).filter((n) => n.href !== "/");
  const close = () => setOpen(false);
  return (
    <header className="lc-header">
      <div className="lc-header-row">
        <Brand />
        <nav className="lc-nav" aria-label={t.navMain}>
          <Link href="/" className="lc-nav-link" {...navProps("/", pathname)}>
            {t.navComparison}
          </Link>
          {links.map((n) => (
            <Link key={n.href} href={n.href} className="lc-nav-link" {...navProps(n.href, pathname)}>
              {n.label}
            </Link>
          ))}
        </nav>
        <div className="lc-header-actions">
          <AccountArea pricingHref="/pricing/" />
          <button
            type="button"
            className="lc-menu-btn"
            aria-expanded={open}
            aria-controls="lc-phone-menu"
            aria-label={open ? t.closeMenu : t.menu}
            onClick={() => setOpen((o) => !o)}
          >
            <span>{t.menu}</span>
            <svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true">
              <path d={open ? "M3 3l12 12M15 3L3 15" : "M2 4h14M2 9h14M2 14h14"} stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
            </svg>
          </button>
        </div>
      </div>
      <div id="lc-phone-menu" className="lc-phone-menu" data-open={open ? "true" : undefined}>
        <nav aria-label={t.navPhone}>
          <Link href="/" {...navProps("/", pathname)} onClick={close}>
            {t.navComparison}
          </Link>
          {links.map((n) => (
            <Link key={n.href} href={n.href} {...navProps(n.href, pathname)} onClick={close}>
              {n.label}
            </Link>
          ))}
        </nav>
        <AccountArea layout="list" pricingHref="/pricing/" />
      </div>
    </header>
  );
}

export function SiteFooter({ config: _cfg, language }: { config?: SiteConfig; language?: string }) {
  const groups = config.footerGroups ?? [];
  return (
    <footer className="lc-footer">
      <div className="lc-footer-grid">
        <div className="lc-footer-brand">
          <Brand small />
          <p>{config.description}</p>
        </div>
        {groups.map((g) => (
          <div className="lc-footer-group" key={g.title}>
            <h3 className="lc-footer-title">{g.title}</h3>
            <ul>
              {(g.links ?? []).map((l) => (
                <li key={l.href}>
                  <Link href={l.href}>{l.label}</Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
      <div className="lc-footer-note">
        <p>{config.footerNote}</p>
        <p className="lc-footer-legal">{t.footerRights}</p>
      </div>
    </footer>
  );
}

export default function SiteChrome({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
