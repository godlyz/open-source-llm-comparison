import type { ReactNode } from "react";

/** Inline markdown links ([word](url)) and bold, for approved copy bodies. */
export function prose(text: string): ReactNode[] {
  const out: ReactNode[] = [];
  const re = /\[([^\]]+)\]\(([^)]+)\)|\*\*([^*]+)\*\*/g;
  let last = 0;
  let m: RegExpExecArray | null;
  let i = 0;
  while ((m = re.exec(text))) {
    if (m.index > last) out.push(text.slice(last, m.index));
    if (m[1]) {
      const external = /^https?:/.test(m[2]);
      out.push(
        external ? (
          <a key={i++} href={m[2]} target="_blank" rel="noopener noreferrer">
            {m[1]}
          </a>
        ) : (
          <a key={i++} href={m[2]}>
            {m[1]}
          </a>
        ),
      );
    } else out.push(<strong key={i++}>{m[3]}</strong>);
    last = m.index + m[0].length;
  }
  out.push(text.slice(last));
  return out;
}

/** One approved string with its inline links, in a fragment. */
export function Inline({ text }: { text: string }) {
  return <>{prose(text)}</>;
}

/** Paragraphs of a body string, blank-line separated. */
export function paragraphs(body: string): ReactNode[] {
  return body
    .split(/\n\s*\n/)
    .map((p, i) => (i === 0 && p.length < 90 && !/[.:]$/.test(p) ? <p key={i} className="lc-lede">{prose(p)}</p> : <p key={i}>{prose(p)}</p>));
}

export function MemoryBar({ paramsB, maxB }: { paramsB: number; maxB: number }) {
  const pct = maxB > 0 ? Math.max(4, Math.round((paramsB / maxB) * 100)) : 0;
  return (
    <span className="lc-mem" aria-hidden="true">
      <span>{paramsB}B</span>
      <span className="lc-bar-track">
        <span className="lc-bar-fill" style={{ "--pct": `${pct}%` } as React.CSSProperties} />
      </span>
    </span>
  );
}

export function DateStamp({ date }: { date: string | undefined }) {
  if (!date) return null;
  return (
    <time className="lc-date" dateTime={date}>
      {date}
    </time>
  );
}

export type CopySection = {
  id?: string;
  title?: string;
  body?: string;
  lede?: string;
  items?: { title?: string; body?: string }[];
  steps?: { title?: string; body?: string }[];
  list?: string[];
  table?: { caption?: string; columns?: string[]; rows?: { cells: string[]; [k: string]: unknown }[]; lastCheckedAt?: string };
  [k: string]: unknown;
};

/** One approved content section, in the content column: its heading, body, items, table. */
export function LedgerBits({ section, level = 2, className = "" }: { section: CopySection; level?: 2 | 3; className?: string }) {
  const H = `h${level}` as "h2" | "h3";
  const t = section.table;
  const labelInRows = !!t?.rows?.[0] && (t?.columns?.length ?? 0) >= 2 && (t.rows[0].cells?.length ?? 0) > (t.columns?.length ?? 0) - 0;
  const head: string[] = labelInRows ? ["", ...(t?.columns ?? [])] : (t?.columns ?? []);
  return (
    <section id={section.id} className={`lc-copy ${className}`} aria-labelledby={section.id ? `${section.id}-h` : undefined}>
      {section.title ? <H id={section.id ? `${section.id}-h` : undefined}>{section.title}</H> : null}
      {section.body ? paragraphs(section.body) : null}
      {section.items?.length ? (
        <dl className="lc-items">
          {section.items.map((it, i) => (
            <div key={i} className="lc-item">
              {it.title ? <dt>{it.title}</dt> : null}
              {it.body ? <dd>{prose(it.body)}</dd> : null}
            </div>
          ))}
        </dl>
      ) : null}
      {section.steps?.length ? (
        <ol className="lc-steps">
          {section.steps.map((st, i) => (
            <li key={i}>
              {st.title ? <strong>{st.title}. </strong> : null}
              {st.body ? prose(st.body) : null}
            </li>
          ))}
        </ol>
      ) : null}
      {section.list?.length ? (
        <ul>
          {section.list.map((li, i) => <li key={i}>{prose(li)}</li>)}
        </ul>
      ) : null}
      {t?.rows?.length ? (
        <div className="ss-scroll">
          {t.caption ? <p className="lc-table-cap">{t.caption}</p> : null}
          {t.lastCheckedAt ? <p className="lc-checked">Checked <DateStamp date={t.lastCheckedAt} /> against each model card and provider page.</p> : null}
          <table className="lc-table">
            <thead>
              <tr>{head.map((c, i) => <th key={i} scope="col">{c}</th>)}</tr>
            </thead>
            <tbody>
              {t.rows.map((r, i) => (
                <tr key={i}>
                  {r.cells.map((c, j) => (labelInRows && j === 0 ? <th key={j} scope="row">{c}</th> : <td key={j}>{c}</td>))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : null}
    </section>
  );
}

/** A comma-separated list to a set of lowercase words. */
export const words = (s: string | undefined) => new Set((s ?? "").toLowerCase().split(/[\s,;/]+/).filter(Boolean));
