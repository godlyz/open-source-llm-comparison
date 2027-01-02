"use client";
// Site-owned production tag loaders, mounted once from app/layout.tsx. Unlike
// the measurement kit (lib/shipsite-events.ts, components/SiteEvents.tsx),
// this file is not rewritten by the build.
//
// Shipsite manages no lib/site-config.json here, so the missing public tag id
// is kept in this static module: the page loads it on production builds only,
// with no settings request and no database behind it. site_settings is never
// seeded or overwritten from here, and an unavailable settings API changes
// nothing.
//
// Privacy: the loader stays behind the kit's existing verdict.
// measurementMode "none" and firstPartyOnly never load a vendor; "session"
// waits for the consent control's 'shipsite:analytics-consent' dispatch (the
// same event allowMeasurement() listens for); and in aggregate mode a browser
// sending Do Not Track or Global Privacy Control is not counted, exactly as
// lib/shipsite-events.ts decides which events reach the vendors. The same
// mayReport() call gates both, so a page either loads the tag and forwards
// events to it, or does neither.
//
// Duplicate requests: a window flag plus a check for an already-inserted
// container script keep the loader to one gtm.js request per page load,
// however often the layout remounts or the kit regenerates.
import { useEffect } from "react";
import { mayReport } from "./shipsite-events";
import measurementMode, { firstPartyOnly } from "./shipsite-measure-mode";

// Public tag ids. analyticsTags.gtm is the container Shipsite supplied for
// this site. GA4 keeps its own existing loader and is never touched here; no
// Cloudflare or Plausible id was supplied, so no loader is added for them.
const analyticsTags: { gtm?: string } = { gtm: "GTM-PNWTJW8B" };
const GTM_ID = /^GTM-[A-Za-z0-9_-]{1,32}$/;

function loadGtm(containerId: string): void {
  const w = window as any;
  if (w.__shipsiteGtmLoaded) return;
  // A document that already started the container (a cached page's own
  // loader) must not see gtm.js requested twice.
  if (document.querySelector('script[src*="googletagmanager.com/gtm.js?"]')) {
    w.__shipsiteGtmLoaded = true;
    return;
  }
  w.__shipsiteGtmLoaded = true;
  w.dataLayer = w.dataLayer || [];
  w.dataLayer.push({ "gtm.start": Date.now(), event: "gtm.js" });
  // The container loader in the owner's published shape:
  // gtm.js?id=<analyticsTags.gtm>.
  const script = document.createElement("script");
  script.async = true;
  script.src = `https://www.googletagmanager.com/gtm.js?id=${encodeURIComponent(containerId)}`;
  document.head.appendChild(script);
}

function loadProductionTags(): void {
  // Production builds only; preview and local builds never load a vendor tag.
  if (process.env.NEXT_PUBLIC_BUILD_ENV !== "production") return;
  if (firstPartyOnly || measurementMode === "none") return;
  // The kit's own verdict: aggregate without DNT/GPC, or "session" after consent.
  if (!mayReport()) return;
  const gtm = analyticsTags.gtm;
  if (typeof gtm === "string" && GTM_ID.test(gtm)) loadGtm(gtm);
}

// Renders nothing; the layout mounts it once beside the kit's watcher.
export function ProductionAnalyticsTags(): null {
  useEffect(() => {
    loadProductionTags();
    // In "session" mode consent can arrive after mount; the consent control
    // dispatches this same event the kit listens for.
    const onConsent = (event: Event): void => {
      if ((event as CustomEvent).detail === true) loadProductionTags();
    };
    window.addEventListener("shipsite:analytics-consent", onConsent);
    return () => window.removeEventListener("shipsite:analytics-consent", onConsent);
  }, []);
  return null;
}
