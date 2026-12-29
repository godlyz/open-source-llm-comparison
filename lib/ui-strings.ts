// The words the site's own code writes, in every language the site serves.
//
// Page copy lives in content/*.json. Everything else a visitor reads comes
// from here: a tool's labels, buttons, placeholders, progress and result
// states, error messages and their fixes, aria-labels, the header's and the
// footer's own words. A component never writes a sentence inline.
//
// How a page uses it: the page (a server component) knows its language
// (the resolved locale's code, or siteConfig.language) and passes
// `uiStringsFor(language)` to its "use client" tool as a prop; the tool
// renders `t.someKey`. This module imports nothing, so a client component
// that does import it ships only these strings, never lib/site-config.json.
// A new language is then a data change: add its entry below and its pages
// under /{code}/, and no component changes.
//
// The site's to write and extend: the starter ships it empty.

/** Every string the site's code uses, in the primary language. */
const primary = {
  // chrome
  navMain: "Main",
  navPhone: "Site menu",
  navComparison: "Comparison",
  menu: "Menu",
  closeMenu: "Close menu",
  footerRights: "Independent, unofficial reference. Figures are quoted from each maker's model card and dated.",
  // home table tool
  toolLabel: "Open source LLM comparison table",
  filterPlaceholder: "Filter by model, license or size",
  filterLabel: "Filter the table",
  clearFilter: "Clear",
  rowsCount: "{count} of {total} models shown",
  noRows: "No model matches this filter. Clear it to see every row.",
  checkedOn: "Checked {date}",
  sourceLink: "Model card",
  memAt16: "About {gb} GB at 16-bit",
  // cost calculator
  calcLabel: "Self-host vs API cost calculator",
  fMonthlyTokens: "Monthly tokens",
  fMonthlyTokensHint: "Total tokens you send and receive in a month.",
  fApiPrice: "API price per million tokens",
  fGpuHourly: "GPU hourly cost",
  fGpuCount: "GPUs",
  fUtil: "Average utilisation",
  calcStart: "Calculate",
  calcHint: "Enter your monthly token volume.",
  calcNeedTokens: "Add a monthly token volume",
  resultTitle: "Monthly cost",
  resultSelf: "Self-host",
  resultApi: "API",
  resultBreakEven: "Break-even",
  resultBreakEvenText: "{tokens} million tokens a month",
  resultCheaper: "{option} is cheaper at this volume.",
  calcExample: "Try an example: 40 million tokens a month, $2 per million from the API, one GPU at $2.20 an hour.",
  calcReset: "Reset",
  calcWorking: "Calculating",
  // contact
  contactSend: "Send message",
  contactName: "Name",
  contactEmail: "Email for the reply",
  contactMessage: "Message",
  contactSending: "Sending",
  contactSent: "Your message was stored. The owner answers each one by email.",
  contactError: "The message could not be stored. Check the fields and try again.",
  contactNeedMessage: "Write a message first.",
  contactNeedEmail: "Add an email for the reply.",
  // legal pages
  lastUpdated: "Last updated {date}",
  // pricing
  monthly: "Monthly",
  yearly: "Yearly",
  perMonth: "/month",
  perYear: "/year",
  saveYearly: "Save {amount} a year",
  billedYearly: "Billed {amount} a year",
  mostPopular: "Most popular",
  free: "Free",
  soldOut: "Sales are paused",
  plansNote: "Plans are not on sale yet. Reading the table and using the calculator are free.",
  compareFeatures: "What each plan includes",
  faqTitle: "Questions",
  // samples
  sampleLabel: "Sample",
  sampleLoad: "Load this sample",
  sampleUndo: "Clear sample",
  backToTable: "Back to the comparison table",
  plansTitle: "Plans",
  billingPeriod: "Billing period",
} satisfies Record<string, string>;

export type UiStringKey = keyof typeof primary;
export type UiStrings = Record<UiStringKey, string>;

/** Each secondary language, keyed by its locale code ("es", "pt"). Written
 * for that market, not translated word for word: its examples, units and
 * genres are the ones its visitors know. A key left out shows the primary
 * text, which QA reports on that locale's pages. */
const translations: Record<string, Partial<UiStrings>> = {
};

/** The strings of one language, the primary text filling any key it lacks. */
export function uiStringsFor(language: string): UiStrings {
  const code = (language || "").trim().toLowerCase();
  const own = translations[code] ?? translations[code.split("-")[0]] ?? {};
  return { ...primary, ...own } as UiStrings;
}

/** Fill "{name}" slots: formatMessage(t.toolErrorTooLarge, { limit: "50 MB" }). */
export function formatMessage(template: string, values: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (slot, name: string) => (name in values ? String(values[name]) : slot));
}

/** A number as this language writes it (1,234.5 or 1.234,5). */
export function formatNumber(value: number, language: string, options?: Intl.NumberFormatOptions): string {
  return new Intl.NumberFormat(language || "en", options).format(value);
}

/** A price in its own currency, as this language writes it (R$ 29,90, 9,99 €). */
export function formatPrice(amount: number, currency: string, language: string): string {
  return new Intl.NumberFormat(language || "en", { style: "currency", currency }).format(amount);
}
