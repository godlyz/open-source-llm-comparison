"use client";

import { useState } from "react";
import Link from "next/link";
import { SiteHeader, SiteFooter } from "@/components/site/SiteChrome";
import type { SiteConfig } from "@/lib/site-config";
type Language = string;
import { uiStringsFor } from "@/lib/ui-strings";
import { Inline } from "./LedgerBits";
import type { PageContent, PageSection } from "@/lib/content";

const t = uiStringsFor("en");

type Table = { caption?: string; columns?: string[]; rows?: { cells?: string[] }[]; lastCheckedAt?: string };
type CompareSection = PageSection & { table?: Table };

// Prices are the approved copy's (content/pricing.json, section "plans"): $9 and $29 monthly, 20% less on a year.
const PLANS = [
  { id: "pro", name: "Pro", monthly: 9, yearlyMonthly: 7.17, yearlyTotal: 86,
    blurb: "For one person choosing a model: keep shortlists, cost scenarios and a watch list for one project.",
    perks: ["Save shortlists", "Keep cost scenarios", "Watch models for new benchmark scores"] },
  { id: "team", name: "Team", monthly: 29, yearlyMonthly: 23.17, yearlyTotal: 278,
    blurb: "For groups evaluating models together: everything in Pro, more usage, shortlists the team shares.",
    perks: ["Everything in Pro, with more usage", "Shortlists the whole team shares", "Seats for five people"] },
];

function PlanCard({ plan, yearly }: { plan: (typeof PLANS)[number]; yearly: boolean }) {
  return (
    <article className="lc-plan" data-shipsite-plan-option={plan.id} aria-label={plan.name}>
      <h3>{plan.name}</h3>
      <p className="lc-plan-blurb">{plan.blurb}</p>
      <p className="lc-plan-amount">
        <span className="lc-plan-price">${yearly ? plan.yearlyMonthly.toFixed(2) : plan.monthly}</span>
        <span className="lc-plan-unit">{t.perMonth}</span>
      </p>
      <p className="lc-plan-terms">{yearly ? t.billedYearly.replace("{amount}", `$${plan.yearlyTotal}`) : t.monthly}</p>
      <ul className="lc-plan-perks">{plan.perks.map((perk) => <li key={perk}>{perk}</li>)}</ul>
    </article>
  );
}

export default function PricingPage({ content, config, currentPath = "/pricing/", language = "en" }: { content: PageContent; config: SiteConfig; currentPath?: string; language?: string }) {
  const [yearly, setYearly] = useState(false);
  const secs = content.sections ?? [];
  const plansCopy = secs.find((s) => s.id === "plans");
  const compare = secs.find((s) => (s as CompareSection).table) as CompareSection | undefined;
  const rest = secs.filter((s) => s !== plansCopy && s !== compare);
  const columns = compare?.table?.columns ?? [];
  const rows = compare?.table?.rows ?? [];
  return (
    <>
    <a className="ss-skip" href="#main">Skip to content</a>
    <SiteHeader config={config} currentPath={currentPath} language={language} />
    <main id="main" className="lc-page lc-pricing">
      <header className="lc-page-head">
        <h1>{content.h1}</h1>
        <p className="lc-lede"><Inline text={content.heroText} /></p>
      </header>

      <section className="ss-section lc-section" id="plans" aria-labelledby="plans-h">
        <div className="lc-section-head">
          <h2 id="plans-h">{plansCopy?.title ?? t.plansTitle}</h2>
          {plansCopy ? <p><Inline text={plansCopy.body} /></p> : null}
        </div>
        <div className="lc-toggle" role="group" aria-label={t.billingPeriod}>
          <button type="button" aria-pressed={!yearly} onClick={() => setYearly(false)}>{t.monthly}</button>
          <button type="button" aria-pressed={yearly} onClick={() => setYearly(true)}>{t.yearly}</button>
        </div>
        <div className="lc-plans">
          {PLANS.map((plan) => <PlanCard key={plan.id} plan={plan} yearly={yearly} />)}
        </div>
        <p className="lc-plan-closed">{t.plansNote}</p>
        {plansCopy ? (
          <ul className="lc-points lc-plan-copy">
            {(plansCopy.items ?? []).map((it) => <li key={it.title}><strong>{it.title}</strong> — <Inline text={it.body} /></li>)}
          </ul>
        ) : null}
      </section>

      {compare ? (
        <section className="ss-section lc-section" id="compare" aria-labelledby="compare-h">
          <div className="lc-section-head">
            <h2 id="compare-h">{compare.title}</h2>
            <p><Inline text={compare.body} /></p>
          </div>
          <div className="ss-scroll">
            <table className="lc-table">
              <thead><tr><th scope="col">{t.compareFeatures}</th>{columns.map((c) => <th key={c} scope="col">{c}</th>)}</tr></thead>
              <tbody>
                {rows.map((row, n) => <tr key={n}>{(row.cells ?? []).map((cell, i) => i === 0 ? <th scope="row" key={i}>{cell}</th> : <td key={i}>{cell}</td>)}</tr>)}
              </tbody>
            </table>
          </div>
          {compare.table?.lastCheckedAt ? <p className="lc-checked">{t.lastUpdated.replace("{date}", "")}<time dateTime={compare.table.lastCheckedAt}>{compare.table.lastCheckedAt}</time></p> : null}
        </section>
      ) : null}

      {rest.map((s) => (
        <section key={s.id} id={s.id} className="ss-section lc-section" aria-labelledby={`s-${s.id}`}>
          <h2 id={`s-${s.id}`}>{s.title}</h2>
          <Inline text={s.body} />
          {(s.items ?? []).length ? <ul className="lc-points">{(s.items ?? []).map((it) => <li key={it.title}><strong>{it.title}</strong> — <Inline text={it.body} /></li>)}</ul> : null}
        </section>
      ))}

      <section className="ss-section lc-section lc-faq" id="faq" aria-labelledby="faq-h">
        <h2 id="faq-h">{t.faqTitle}</h2>
        {(content.faq ?? []).map((f) => (
          <details className="ss-faq-item" key={f.question}><summary>{f.question}</summary><p><Inline text={f.answer} /></p></details>
        ))}
      </section>

      <p className="lc-closing"><Link className="lc-btn lc-btn-primary" href="/#model-table">{t.backToTable}</Link></p>
    </main>
    <SiteFooter config={config} />
    </>
  );
}
