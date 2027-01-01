"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import type { SiteConfig } from "@/lib/site-config";
import type { PageContent } from "@/lib/content";
import { SiteHeader, SiteFooter } from "@/components/site/SiteChrome";
import { HeroTool, Section, Faq } from "@/components/Layout";
import { Inline, LedgerBits } from "./LedgerBits";

type Props = { config: SiteConfig; content: PageContent; currentPath?: string; language?: string };

const num = (v: string) => {
  const n = Number(v);
  return Number.isFinite(n) ? n : 0;
};
const usd = (n: number) => "$" + (n >= 100 ? Math.round(n).toLocaleString("en-US") : n.toFixed(2));
const mTok = (n: number) => (n >= 1 ? n.toFixed(n >= 10 ? 0 : 1) : n.toFixed(2)) + "M";

export default function SelfHostVsApiCostPage({ config, content, currentPath, language }: Props) {
  const [v, setV] = useState({ gpu_rate: "2.0", hours_per_month: "720", input_tokens_m: "200", input_rate: "0.2", output_tokens_m: "50", output_rate: "0.6" });
  const [scale, setScale] = useState(1);
  const [ran, setRan] = useState(false);
  const set = (k: string) => (e: React.ChangeEvent<HTMLInputElement>) => setV((s) => ({ ...s, [k]: e.target.value }));

  const r = useMemo(() => {
    const gpu = num(v.gpu_rate), h = num(v.hours_per_month), it = num(v.input_tokens_m) * scale, ir = num(v.input_rate), ot = num(v.output_tokens_m) * scale, or = num(v.output_rate);
    const hardware = gpu * h;
    const api = it * ir + ot * or;
    const valid = gpu > 0 && h > 0 && (it > 0 || ot > 0) && ir >= 0 && or >= 0;
    const apiPerM = it + ot > 0 ? api / (it + ot) : 0;
    return { valid, hardware, api, cheaper: hardware < api ? "self-host" : "api", even: it + ot > 0 && apiPerM > 0 ? ((it + ot) * hardware) / api : 0 };
  }, [v, scale]);

  const s = Object.fromEntries(content.sections.map((x) => [x.id, x]));
  const ctas = content.ctas ?? [];

  return (
    <>
      <a className="ss-skip" href="#main">Skip to content</a>
      <SiteHeader config={config} currentPath={currentPath} language={language} />
      <main id="main" className="lc-page">
        <HeroTool id="cost-calculator" title={content.h1} intro={<><p className="lc-lede lc-prose"><Inline text={content.heroText} /></p><p className="lc-plan-closed">The table and the calculator are free; a paid plan only adds saved shortlists, cost scenarios and watched models.</p></>}>
          <form className="lc-calc" data-tool="break-even" data-capability="break-even" data-operation="formula" data-state={ran ? (r.valid ? "success" : "error") : "idle"} onSubmit={(e) => { e.preventDefault(); setRan(true); }} aria-label="Break-even calculator">
          <button type="submit" className="lc-btn ss-primary" data-jtbd-action="calculate" data-testid="break-even-run" style={{ justifySelf: "start" }}>Compare monthly costs</button>
          <div className="lc-calc-fields">
            <label>GPU hourly rate (USD)<input className="lc-input" id="gpu_rate" name="gpu_rate" type="number" inputMode="decimal" min="0" step="0.01" value={v.gpu_rate} onChange={set("gpu_rate")} /></label>
            <label>GPU hours<input className="lc-input" id="hours_per_month" name="hours_per_month" type="number" inputMode="numeric" min="0" step="1" value={v.hours_per_month} onChange={set("hours_per_month")} /></label>
            <label>Input tokens (millions)<input className="lc-input" id="input_tokens_m" name="input_tokens_m" type="number" inputMode="decimal" min="0" step="1" value={v.input_tokens_m} onChange={set("input_tokens_m")} /></label>
            <label>API input price (USD per million)<input className="lc-input" id="input_rate" name="input_rate" type="number" inputMode="decimal" min="0" step="0.01" value={v.input_rate} onChange={set("input_rate")} /></label>
            <label>Output tokens (millions)<input className="lc-input" id="output_tokens_m" name="output_tokens_m" type="number" inputMode="decimal" min="0" step="1" value={v.output_tokens_m} onChange={set("output_tokens_m")} /></label>
            <label>API output price (USD per million)<input className="lc-input" id="output_rate" name="output_rate" type="number" inputMode="decimal" min="0" step="0.01" value={v.output_rate} onChange={set("output_rate")} /></label>
          </div>
          <p className="lc-ledger-count" style={{ margin: 0 }}>
            Scale usage:{" "}
            {[0.25, 1, 4].map((m) => (
              <button key={m} type="button" className="lc-chip" aria-pressed={scale === m} onClick={() => setScale(m)} style={{ marginLeft: 8 }}>{m < 1 ? "Quarter" : m === 1 ? "×1" : "×4"}</button>
            ))}
          </p>
          <div className="lc-calc-result" data-tool-output role="status" aria-live="polite" data-state={ran && r.valid ? "success" : ran ? "error" : "idle"}>
            <div className="lc-figure"><span>Self-host, monthly</span><b>{usd(r.hardware)}</b></div>
            <div className="lc-figure lc-figure--ochre"><span>API, monthly</span><b>{r.valid ? usd(r.api) : "—"}</b></div>
            <div className="lc-figure"><span>Cheaper today</span><b style={{ fontSize: 22 }}>{r.valid ? (r.cheaper === "self-host" ? "Self-hosting" : "The API") : "Add a price"}</b>{r.valid && r.even > 0 ? <span style={{ display: "block", fontSize: 14, marginTop: 4 }}>Break-even at {mTok(r.even)} tokens a month</span> : null}</div>
          </div>
          {!r.valid ? <p className="lc-error" role="alert" style={{ margin: 0 }}>Enter a GPU rate above zero and at least one token volume to compare.</p> : null}
        </form>
        </HeroTool>

        {content.sections.map((sec) => {
          if (sec.id === "closing") {
            return (
              <Section key={sec.id} id={sec.id} title={sec.title} level={2}>
                <div className="lc-closing">
                  <p className="lc-prose"><Inline text={sec.body} /></p>
                  {ctas.filter((c) => c.href.startsWith("/#")).map((c) => <a key={c.href} className="lc-btn lc-btn-primary" href={c.href}>{c.label}</a>)}
                  {ctas.filter((c) => !c.href.startsWith("/#")).map((c) => <Link key={c.href} className="lc-btn ss-primary" href={c.href}>{c.label}</Link>)}
                  <p className="lc-prose">Want to know where these figures come from and how they are kept honest? <Link href="/about/">About Open Source LLM Comparison</Link> explains the primary sources, the monthly re-check and how to report a correction.</p>
                </div>
              </Section>
            );
          }
          return <LedgerBits key={sec.id} section={sec} />;
        })}

        {content.faq?.length ? <Section id="faq" title="Questions" level={2}><Faq items={content.faq.map((f) => ({ question: f.question, answer: f.answer }))} /></Section> : null}
      </main>
      <SiteFooter config={config} />
    </>
  );
}
