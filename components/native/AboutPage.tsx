import Link from "next/link";
import type { SiteConfig } from "@/lib/site-config";
import type { PageContent } from "@/lib/content";
import { SiteHeader, SiteFooter } from "@/components/site/SiteChrome";
import { Section, Faq } from "@/components/Layout";
import { Inline, LedgerBits } from "./LedgerBits";

type Props = { config: SiteConfig; content: PageContent; currentPath?: string; language?: string };

export default function AboutPage({ config, content, currentPath, language }: Props) {
  const ctas = content.ctas ?? [];
  return (
    <>
      <a className="ss-skip" href="#main">Skip to content</a>
      <SiteHeader config={config} currentPath={currentPath} language={language} />
      <main id="main" className="lc-page">
        <Section id="about" title={content.h1} level={1}>
          <p className="lc-lede lc-prose"><Inline text={content.heroText} /></p>
          {ctas.map((c) => (
            <Link key={c.href} className="lc-btn ss-primary" href={c.href}>{c.label}</Link>
          ))}
        </Section>

        {content.sections.map((sec) => <LedgerBits key={sec.id} section={sec} />)}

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
