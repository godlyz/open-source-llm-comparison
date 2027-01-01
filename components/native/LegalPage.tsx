import Link from "next/link";
import { uiStringsFor } from "@/lib/ui-strings";
import { Inline } from "./LedgerBits";
import type { PageContent } from "@/lib/content";

const t = uiStringsFor("en");

/** A policy page: its sections in their approved order, each a title with its text and items. */
export function LegalPage({ content, toolHref = "/" }: { content: PageContent; toolHref?: string }) {
  const date = (content as { schema?: { dateModified?: string } }).schema?.dateModified;
  return (
    <div className="lc-page lc-legal">
      <header className="lc-page-head">
        <h1>{content.h1}</h1>
        <p className="lc-lede"><Inline text={content.heroText} /></p>
      </header>
      <div className="lc-prose">
        {content.sections.map((s) => (
          <section key={s.id} id={s.id} className="ss-section lc-section" aria-labelledby={`s-${s.id}`}>
            <h2 id={`s-${s.id}`}>{s.title}</h2>
            <Inline text={s.body} />
            {(s.items ?? []).length ? (
              <dl className="lc-dl">
                {(s.items ?? []).map((it) => <div key={it.title}><dt>{it.title}</dt><dd><Inline text={it.body} /></dd></div>)}
              </dl>
            ) : null}
          </section>
        ))}
        {date ? <p className="lc-checked">{t.lastUpdated.replace("{date}", "")} <time dateTime={date}>{date}</time></p> : null}
        <p className="lc-closing"><Link href={toolHref}>{t.backToTable}</Link></p>
      </div>
    </div>
  );
}
