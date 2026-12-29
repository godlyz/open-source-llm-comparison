"use client";

import { useState } from "react";
import Link from "next/link";
import { uiStringsFor } from "@/lib/ui-strings";
import { SiteHeader, SiteFooter } from "@/components/site/SiteChrome";
import { Inline } from "./LedgerBits";
import type { SiteConfig } from "@/lib/site-config";
import type { PageContent } from "@/lib/content";

type Props = { config: SiteConfig; content: PageContent; currentPath?: string; language?: string };

export default function ContactPage({ config, content, currentPath, language }: Props) {
  const t = uiStringsFor(language ?? "en");
  const [status, setStatus] = useState("");
  const [busy, setBusy] = useState(false);
  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    const message = String(data.get("message") ?? "").trim();
    const email = String(data.get("email") ?? "").trim();
    if (!message) { setStatus(t.contactNeedMessage); return; }
    if (!email.includes("@")) { setStatus(t.contactNeedEmail); return; }
    setBusy(true); setStatus(t.contactSending);
    try {
      const res = await fetch("/api/_site/contact", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email, message, name: String(data.get("name") ?? ""), page: location.pathname }) });
      setStatus(res.ok ? t.contactSent : t.contactError);
      if (res.ok) form.reset();
    } catch { setStatus(t.contactError); }
    setBusy(false);
  }
  return (
    <>
      <a className="ss-skip" href="#main">Skip to content</a>
      <SiteHeader config={config} currentPath={currentPath} language={language} />
      <main id="main" className="lc-page">
        <header className="lc-page-head">
          <h1>{content.h1}</h1>
          <p className="lc-lede"><Inline text={content.heroText} /></p>
        </header>
        <div className="lc-contact-grid">
          <form className="lc-form" data-shipsite-contact onSubmit={submit} noValidate>
            <div className="lc-field">
              <label htmlFor="c-name">{t.contactName}</label>
              <input id="c-name" name="name" type="text" autoComplete="name" />
            </div>
            <div className="lc-field">
              <label htmlFor="c-email">{t.contactEmail}</label>
              <input id="c-email" name="email" type="email" autoComplete="email" required aria-describedby="c-status" />
            </div>
            <div className="lc-field">
              <label htmlFor="c-message">{t.contactMessage}</label>
              <textarea id="c-message" name="message" rows={7} required aria-describedby="c-status" />
            </div>
            <input className="lc-hp" type="text" name="company" tabIndex={-1} autoComplete="off" aria-hidden="true" />
            <button className="lc-btn lc-btn-primary" type="submit" aria-busy={busy}>{busy ? t.contactSending : t.contactSend}</button>
            <p className="lc-status" data-shipsite-status role="status" aria-live="polite">{status}</p>
          </form>
          <div className="lc-contact-aside">
            {content.sections.map((s) => (
              <section key={s.id} id={s.id} aria-labelledby={`s-${s.id}`}>
                <h2 id={`s-${s.id}`}>{s.title}</h2>
                <Inline text={s.body} />
                <ul className="lc-points">
                  {(s.items ?? []).map((it) => <li key={it.title}><strong>{it.title}</strong> — <Inline text={it.body} /></li>)}
                </ul>
              </section>
            ))}
          </div>
        </div>
        <p className="lc-closing"><Link href="/">{t.backToTable}</Link></p>
      </main>
      <SiteFooter config={config} />
    </>
  );
}
