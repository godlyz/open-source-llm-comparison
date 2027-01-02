"use client";

import Link from "next/link";
import type { SiteConfig } from "@/lib/site-config";
import type { PageContent } from "@/lib/content";
import { SiteHeader, SiteFooter } from "@/components/site/SiteChrome";
import { HeroTool, Section, Faq } from "@/components/Layout";
import { Inline, LedgerBits } from "./LedgerBits";

// Growth guide /best-open-source-llm/ — a sourced, dated ranking built from the
// same benchmark, license and deployment data as the homepage table. The page
// has no tool of its own: the hero actions hand off to the hub comparison table
// and the sibling cost calculator, and every figure arrives already sourced and
// dated in content/best_open_source_llm.json.
type Props = { config: SiteConfig; content: PageContent; currentPath?: string; language?: string };

export default function BestOpenSourceLlmPage({ config, content, currentPath, language }: Props) {
  const ctas = content.ctas ?? [];

  return (
    <>
      <a className="ss-skip" href="#main">Skip to content</a>
      <SiteHeader config={config} currentPath={currentPath} language={language} />
      <main id="main" className="lc-page">
        <HeroTool
          id="best-open-source-llm"
          title={content.h1}
          intro={
            <>
              <p className="lc-lede lc-prose">
                <Inline text={content.heroText} />
              </p>
            </>
          }
        >
          <div className="lc-closing">
            {ctas
              .filter((c) => !c.href.startsWith("/#"))
              .map((c) => (
                <Link key={c.href} className="lc-btn ss-primary" href={c.href}>
                  {c.label}
                </Link>
              ))}
            {ctas
              .filter((c) => c.href.startsWith("/#"))
              .map((c) => (
                <a key={c.href} className="lc-btn lc-btn-primary" href={c.href}>
                  {c.label}
                </a>
              ))}
          </div>
        </HeroTool>

        {content.sections.map((sec) => {
          if (sec.id === "closing") {
            return (
              <Section key={sec.id} id={sec.id} title={sec.title} level={2}>
                <div className="lc-closing">
                  <p className="lc-prose">
                    <Inline text={sec.body} />
                  </p>
                  {ctas.filter((c) => c.href.startsWith("/#")).map((c) => (
                    <a key={c.href} className="lc-btn lc-btn-primary" href={c.href}>
                      {c.label}
                    </a>
                  ))}
                  {ctas.filter((c) => !c.href.startsWith("/#")).map((c) => (
                    <Link key={c.href} className="lc-btn ss-primary" href={c.href}>
                      {c.label}
                    </Link>
                  ))}
                  <p className="lc-prose">
                    Want to know where these figures come from and how they are kept honest?{" "}
                    <Link href="/about/">About Open Source LLM Comparison</Link> explains the primary
                    sources, the monthly re-check and how to report a correction.
                  </p>
                </div>
              </Section>
            );
          }
          return <LedgerBits key={sec.id} section={sec} />;
        })}

        {content.faq?.length ? (
          <Section id="faq" title="Questions" level={2}>
            <Faq items={content.faq.map((f) => ({ question: f.question, answer: f.answer }))} />
          </Section>
        ) : null}
      </main>
      <SiteFooter config={config} />
    </>
  );
}
