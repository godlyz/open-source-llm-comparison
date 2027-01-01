"use client";

import { useEffect } from "react";
import { siteConfig } from "../lib/site-config";

type AnalyticsTags = {
  ga4?: string;
  gtm?: string;
  clarity?: string;
  cloudflare?: string;
  plausible?: { src: string; domain: string };
};

// StrictMode runs effects twice in development and a re-mounted tree would
// run it again in production: this flag keeps the vendor bootstrap one-shot.
let analyticsLoaded = false;

/** Loads the owner's measurement tags from lib/site-config.json
 *  (analyticsTags) on the production build only. Renders nothing: the effect
 *  appends each vendor's script to <head> and writes the vendor's bootstrap
 *  as ordinary code, never as script text. Preview builds load no analytics. */
export function AnalyticsLoader() {
  useEffect(() => {
    if (process.env.NEXT_PUBLIC_BUILD_ENV !== "production") return;
    if (analyticsLoaded) return;
    const tags = (siteConfig.analyticsTags ?? null) as AnalyticsTags | null;
    if (!tags) return;
    analyticsLoaded = true;

    const win = window as unknown as {
      dataLayer?: unknown[];
      gtag?: (...args: unknown[]) => void;
      clarity?: ((...args: unknown[]) => void) & { q?: unknown[] };
    };
    const loaded = (src: string) => Boolean(document.head.querySelector(`script[src="${src}"]`));
    const append = (src: string, attrs: [string, string][] = [], defer = false) => {
      if (loaded(src)) return;
      const script = document.createElement("script");
      script.src = src;
      if (defer) script.defer = true;
      else script.async = true;
      for (const [name, value] of attrs) script.setAttribute(name, value);
      document.head.appendChild(script);
    };

    // GA4
    if (typeof tags.ga4 === "string" && /^[A-Za-z0-9_-]+$/.test(tags.ga4)) {
      win.dataLayer = win.dataLayer || [];
      win.gtag = function () {
        (win.dataLayer as unknown[]).push(arguments);
      };
      win.gtag("js", new Date());
      win.gtag("config", tags.ga4);
      append(`https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(tags.ga4)}`);
    }

    // Google Tag Manager
    if (typeof tags.gtm === "string" && /^[A-Za-z0-9_-]+$/.test(tags.gtm)) {
      win.dataLayer = win.dataLayer || [];
      win.dataLayer.push({ "gtm.start": Date.now(), event: "gtm.js" });
      append(`https://www.googletagmanager.com/gtm.js?id=${encodeURIComponent(tags.gtm)}`);
    }

    // Microsoft Clarity
    if (typeof tags.clarity === "string" && /^[A-Za-z0-9_-]+$/.test(tags.clarity)) {
      const existing = win.clarity;
      if (!existing) {
        const stub = function clarityStub() {
          const self = clarityStub as ((...args: unknown[]) => void) & { q?: unknown[] };
          (self.q = self.q || []).push(arguments);
        } as ((...args: unknown[]) => void) & { q?: unknown[] };
        win.clarity = stub;
      }
      append(`https://www.clarity.ms/tag/${encodeURIComponent(tags.clarity)}`);
    }

    // Cloudflare Web Analytics
    if (typeof tags.cloudflare === "string" && /^[A-Za-z0-9_-]+$/.test(tags.cloudflare)) {
      append(
        "https://static.cloudflareinsights.com/beacon.min.js",
        [["data-cf-beacon", JSON.stringify({ token: tags.cloudflare })]],
        true,
      );
    }

    // Plausible — the src ships in the config (never written here).
    const plausible = tags.plausible;
    if (plausible && typeof plausible.src === "string" && typeof plausible.domain === "string" && plausible.domain) {
      try {
        const url = new URL(plausible.src);
        if (url.protocol === "https:") append(url.toString(), [["data-domain", plausible.domain]], true);
      } catch {
        // An unparseable or non-https src is skipped, not rewritten.
      }
    }
  }, []);
  return null;
}
