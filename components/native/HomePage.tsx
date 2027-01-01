"use client";

import { useMemo, useState } from "react";
import type { ReactNode } from "react";
import Link from "next/link";
import content from "@/content/home.json";
import { SiteHeader, SiteFooter } from "@/components/site/SiteChrome";
import { DateStamp, MemoryBar, paragraphs, prose, words } from "./LedgerBits";

type TableRow = { cells: string[]; status?: string; recordKey: string; evidenceRefs?: string[]; observedAt?: string; sourceUrl?: string };
type Section = { id: string; title?: string; body?: string; lead?: string; items?: { title?: string; body: string; href?: string; cta?: string }[]; table?: { columns?: string[]; rows: TableRow[] } };
const sections = content.sections as Section[];
const tableSection = sections.find((s) => s.table) as Section & { table: { columns?: string[]; rows: TableRow[] } };
const rows = tableSection.table.rows;
const columns = tableSection.table.columns ?? [];

const PARAM_COL = Math.max(0, columns.findIndex((c) => /param/i.test(c)));
const MAX_PARAMS = Math.max(1, ...rows.map((r) => parseFloat(r.cells[PARAM_COL] ?? "") || 0));

function cellNode(cell: string, col: number) {
  if (col === PARAM_COL) {
    const n = parseFloat(cell);
    const label = cell.replace(/^[\d.]+\s*B/, "").trim();
    return (
      <>
        <MemoryBar paramsB={Number.isFinite(n) ? n : 0} maxB={MAX_PARAMS} />
        {label ? <span className="lc-cell-note">{label}</span> : null}
      </>
    );
  }
  return prose(cell);
}

function LedgerTable({ list }: { list: TableRow[] }) {
  return (
    <div className="lc-table-wrap ss-scroll">
      <table className="lc-table">
        <thead>
          <tr>
            {columns.map((c) => (
              <th key={c} scope="col">
                {c}
              </th>
            ))}
            {list.some((r) => r.sourceUrl) ? <th scope="col">Source</th> : null}
          </tr>
        </thead>
        <tbody>
          {list.map((r) => (
            <tr key={r.recordKey ?? r.cells[0]} data-enter="">
              {r.cells.map((cell, i) => (
                <td key={i}>
                {/check/i.test(columns[i] ?? "") ? <DateStamp date={cell || r.observedAt || ""} /> : cellNode(cell, i)}
              </td>
              ))}
              <td className="lc-table-source">
                {r.sourceUrl ? (
                  <a className="lc-source" href={r.sourceUrl} target="_blank" rel="noopener noreferrer">
                    Source
                  </a>
                ) : null}
              </td>
            </tr>
          ))}
          {list.length === 0 ? (
            <tr>
              <td colSpan={columns.length + (rows.some((r) => r.sourceUrl) ? 1 : 0)} className="lc-empty">
                No model matches these filters. Clear the search or pick another licence.
              </td>
            </tr>
          ) : null}
        </tbody>
      </table>
    </div>
  );
}

function LedgerRows({ list }: { list: TableRow[] }) {
  return (
    <div className="lc-rows">
      {list.map((r) => (
        <article className="lc-row" key={r.recordKey ?? r.cells[0]} data-enter="">
          <div className="lc-row-head">
            <strong>{r.cells[0]}</strong>
            <DateStamp date={r.observedAt} />
          </div>
          <dl>
            {r.cells.slice(1).map((cell, i) => (
              <div key={i} className="lc-row-line">
                <dt>{columns[i + 1]}</dt>
                <dd>{cellNode(cell, i + 1)}</dd>
              </div>
            ))}
          </dl>
          {r.sourceUrl ? (
            <a className="lc-source" href={r.sourceUrl} target="_blank" rel="noopener noreferrer">
              Source
            </a>
          ) : null}
        </article>
      ))}
      {list.length === 0 ? <p className="lc-empty">No model matches these filters.</p> : null}
    </div>
  );
}

const LICENCES = ["Any licence", "Apache-2.0", "MIT", "Llama", "Other"];

function Ledger() {
  const [q, setQ] = useState("");
  const [licence, setLicence] = useState(LICENCES[0]);
  const [fits, setFits] = useState("any");
  const list = useMemo(() => {
    const needles = words(q);
    return rows.filter((r) => {
      const hay = words(r.cells.join(" "));
      if (needles.size && ![...needles].every((n) => [...hay].some((h) => h.includes(n) || n.includes(h)))) return false;
      const lic = (r.cells[columns.findIndex((c) => /licen/i.test(c))] ?? "").toLowerCase();
      if (licence === "MIT" && !/\bmit\b/.test(lic)) return false;
      if (licence === "Apache-2.0" && !/apache/.test(lic)) return false;
      if (licence === "Llama" && !/llama/.test(lic)) return false;
      if (licence === "Other" && /apache|\bmit\b|llama/.test(lic)) return false;
      const params = parseFloat(r.cells[PARAM_COL]) || 0;
      if (fits === "laptop" && params > 16) return false;
      if (fits === "gpu" && params > 80) return false;
      return true;
    });
  }, [q, licence, fits]);
  return (
    <div className="lc-ledger" data-tool="model-shortlist">
      <form
        className="lc-ledger-controls"
        data-capability="model-shortlist"
        data-operation="dataset-query"
        data-state="success"
        onSubmit={(e) => e.preventDefault()}
      >
        <div className="lc-field lc-grow">
          <label htmlFor="query">Search the ledger</label>
          <input id="query" name="query" className="lc-input" type="search" placeholder="Model, maker or licence" value={q} onChange={(e) => setQ(e.target.value)} />
        </div>
        <div className="lc-field">
          <label htmlFor="licence">Licence</label>
          <select id="licence" name="licence" className="lc-select" value={licence} onChange={(e) => setLicence(e.target.value)}>
            {LICENCES.map((l) => (
              <option key={l}>{l}</option>
            ))}
          </select>
        </div>
        <div className="lc-field">
          <label htmlFor="fits">Fits on</label>
          <select id="fits" name="fits" className="lc-select" value={fits} onChange={(e) => setFits(e.target.value)}>
            <option value="any">Any hardware</option>
            <option value="laptop">A laptop (up to 16B)</option>
            <option value="gpu">One GPU (up to 80B)</option>
          </select>
        </div>
        <button
          type="button"
          className="lc-btn lc-ledger-reset"
          onClick={() => {
            setQ("");
            setLicence(LICENCES[0]);
            setFits("any");
          }}
        >
          Reset filters
        </button>
        <p className="lc-ledger-count" role="status" aria-live="polite" data-tool-output="">
          <b>{list.length}</b> of {rows.length} models
        </p>
      </form>
      <LedgerTable list={list} />
      <LedgerRows list={list} />
    </div>
  );
}

function SectionBody({ s }: { s: Section }) {
  return (
    <>
      {s.body ? paragraphs(s.body) : null}
      {s.lead && s.lead !== s.body ? <p>{prose(s.lead)}</p> : null}
      {s.items?.length ? (
        <ul className="lc-points">
          {s.items.map((it, i) => (
            <li key={i}>
              {it.title ? <strong>{prose(it.title)}</strong> : null}
              <div>{paragraphs(it.body)}</div>
            </li>
          ))}
        </ul>
      ) : null}
    </>
  );
}

export default function HomePage() {
  const below = sections.filter((s) => s.id !== tableSection.id);
  const faq = (content as { faq?: { question: string; answer: string }[] }).faq ?? [];
  const cta = content.ctas?.[0];
  const closing = sections[sections.length - 1];
  return (
    <>
      <a className="ss-skip" href="#main">
        Skip to content
      </a>
      <SiteHeader currentPath="/" language="en" />
      <main id="main">
        <section className="ss-section ss-section--tool" id="comparison-table" aria-labelledby="ledger-title">
          <div className="ss-container">
            <h1 id="ledger-title" className="lc-tool-title">
              {content.h1}
            </h1>
            <Ledger />
          </div>
        </section>
        {below.map((s) => (
          <Section key={s.id} s={s} />
        ))}
        {faq.length ? (
          <section className="ss-section" id="faq" aria-labelledby="faq-title">
            <div className="ss-container">
              <h2 id="faq-title">Questions</h2>
              <Faq items={faq} />
            </div>
          </section>
        ) : null}
        <section className="ss-section ss-band" id="closing" aria-labelledby="closing-title">
          <div className="ss-container lc-closing">
            <h2 id="closing-title">{closing?.title ?? "Back to the ledger"}</h2>
            {closing?.body ? paragraphs(closing.body) : null}
            <Link className="lc-btn ss-primary" href={cta?.href ?? "#comparison-table"} data-shipsite-cta="">
              {cta?.label ?? "Filter the table"}
            </Link>
          </div>
        </section>
      </main>
      <SiteFooter language="en" />
    </>
  );
}

function Section({ s }: { s: Section }) {
  const last = s === sections[sections.length - 1];
  if (last) return null;
  return (
    <section className="ss-section" id={s.id} aria-labelledby={`${s.id}-title`}>
      <div className="ss-container">
        {s.title ? <h2 id={`${s.id}-title`}>{s.title}</h2> : null}
        <div className="lc-prose">
          <SectionBody s={s} />
        </div>
      </div>
    </section>
  );
}

function Faq({ items }: { items: { question: string; answer: string }[] }) {
  return (
    <div className="lc-faq">
      {items.map((f, i) => (
        <details key={i}>
          <summary>{f.question}</summary>
          <div>{paragraphs(f.answer)}</div>
        </details>
      ))}
    </div>
  );
}

export { prose as _prose, type ReactNode as _ReactNode };
