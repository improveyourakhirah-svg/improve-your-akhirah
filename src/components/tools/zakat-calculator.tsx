"use client";

import { useEffect, useId, useMemo, useState, type ReactNode } from "react";
import type { Dictionary } from "@/i18n/get-dictionary";
import { fill } from "@/lib/format";
import { asciiDigits } from "@/lib/text-match";
import {
  calculateZakat,
  NISAB_GOLD_TOLA,
  NISAB_SILVER_TOLA,
  TOLA_GRAMS,
  type WeightUnit,
  type ZakatInput,
} from "@/lib/zakat";
import { latestZakatPrices, type ZakatPrices } from "@/lib/zakat-prices";

export type ZakatLabels = Dictionary["zakat"];

/** Money fields, in the order shown, grouped into sections. */
const MONEY_FIELDS = ["cash", "savings", "foreign", "lent", "investments"] as const;
const BUSINESS_FIELDS = ["stock", "resale"] as const;
const LIABILITY_FIELDS = ["debts", "instalments", "wages", "bills"] as const;
type MoneyKey = (typeof MONEY_FIELDS)[number] | (typeof BUSINESS_FIELDS)[number] | (typeof LIABILITY_FIELDS)[number];

/** What is typed, kept as text so half-typed numbers survive; saved on this device only. */
type Form = {
  unit: WeightUnit;
  goldPrice: string;
  silverPrice: string;
  gold: string;
  silver: string;
} & Partial<Record<MoneyKey, string>>;

const STORAGE_KEY = "zakat:v1";
/** How a typed number is tidied when leaving its box: Western digits with commas, which parse() reads back. */
const GROUPED = new Intl.NumberFormat("en-US", { maximumFractionDigits: 3 });
const EMPTY: Form = { unit: "tola", goldPrice: "", silverPrice: "", gold: "", silver: "" };

/** "12,500" or "۱۲٬۵۰۰" → 12500; anything else → undefined. */
function parse(text: string | undefined): number | undefined {
  if (!text) return undefined;
  const clean = asciiDigits(text).replace(/[,\s٬،']/g, "").replace("٫", ".");
  const x = Number(clean);
  return Number.isFinite(x) && x >= 0 ? x : undefined;
}

export function ZakatCalculator({ locale, labels }: { locale: string; labels: ZakatLabels }) {
  const [form, setForm] = useState<Form>(EMPTY);
  const [loaded, setLoaded] = useState(false);
  const [reference, setReference] = useState<ZakatPrices | null>(null);

  // Restore what was typed last time, then fill in today's reference rates where no price was typed.
  useEffect(() => {
    let saved: Form = EMPTY;
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) saved = { ...EMPTY, ...(JSON.parse(raw) as Partial<Form>) };
      if (typeof saved.gold !== "string") saved.gold = ""; // an earlier version stored gold by karat
    } catch {
      // Unreadable or blocked storage: start empty.
    }
    // Restoring saved input from the browser, which isn't known while the page is prerendered.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setForm(saved);
    setLoaded(true);
    latestZakatPrices()
      .then((p) => {
        if (!p) return;
        setReference(p);
        setForm((f) => ({
          ...f,
          goldPrice: f.goldPrice || String(p.goldTola),
          silverPrice: f.silverPrice || String(p.silverTola),
        }));
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (!loaded) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(form));
    } catch {
      // Storage full or blocked: the calculator still works, it just won't remember.
    }
  }, [form, loaded]);

  const input: ZakatInput = useMemo(
    () => ({
      unit: form.unit,
      goldPrice: parse(form.goldPrice),
      silverPrice: parse(form.silverPrice),
      gold: parse(form.gold),
      silver: parse(form.silver),
      ...Object.fromEntries([...MONEY_FIELDS, ...BUSINESS_FIELDS, ...LIABILITY_FIELDS].map((k) => [k, parse(form[k])])),
    }),
    [form],
  );
  const result = calculateZakat(input);

  const nf = useMemo(() => new Intl.NumberFormat(locale, { maximumFractionDigits: 0 }), [locale]);
  const nf2 = useMemo(() => new Intl.NumberFormat(locale, { maximumFractionDigits: 2 }), [locale]);
  const rs = (x: number) => fill(labels.rupees, { n: nf.format(Math.round(x)) });
  const dateText = reference
    ? new Intl.DateTimeFormat(locale, { day: "numeric", month: "long", year: "numeric" }).format(new Date(`${reference.asOf}T00:00:00`))
    : "";

  const set = (patch: Partial<Form>) => setForm((f) => ({ ...f, ...patch }));
  const unitLabel = form.unit === "tola" ? labels.tola : labels.gram;
  const usingReference =
    reference && parse(form.goldPrice) === reference.goldTola && parse(form.silverPrice) === reference.silverTola;

  const statusLine =
    result.status === "due"
      ? labels.resultDue
      : result.status === "below"
        ? labels.resultBelow
        : result.status === "needPrices"
          ? labels.resultNeedPrices
          : labels.resultEmpty;

  return (
    <div className="mx-auto grid w-full max-w-5xl gap-6 pb-20 lg:grid-cols-[minmax(0,1fr)_22rem] lg:pb-0">
      <form onSubmit={(e) => e.preventDefault()} className="space-y-5">
        {/* Prices */}
        <Section title={labels.pricesTitle} text={labels.pricesText}>
          <div className="grid gap-4 sm:grid-cols-2">
            <MoneyField
              label={labels.goldPrice}
              hint={labels.perTola}
              value={form.goldPrice}
              onChange={(v) => set({ goldPrice: v })}
              prefix={labels.rs}
            />
            <MoneyField
              label={labels.silverPrice}
              hint={labels.perTola}
              value={form.silverPrice}
              onChange={(v) => set({ silverPrice: v })}
              prefix={labels.rs}
            />
          </div>
          <p className="mt-3 text-xs leading-relaxed text-muted">
            {reference ? (
              <>
                <span className="block font-semibold text-ink">
                  {fill(labels.marketRate, {
                    date: dateText,
                    gold: rs(reference.goldTola),
                    goldGram: rs(reference.goldTola / TOLA_GRAMS),
                    silver: rs(reference.silverTola),
                    silverGram: rs(reference.silverTola / TOLA_GRAMS),
                  })}
                </span>
                {labels.referenceRate}{" "}
                {!usingReference && (
                  <button
                    type="button"
                    onClick={() => set({ goldPrice: String(reference.goldTola), silverPrice: String(reference.silverTola) })}
                    className="inline-flex min-h-11 items-center font-semibold text-accent underline-offset-4 hover:underline"
                  >
                    {labels.useReference}
                  </button>
                )}
              </>
            ) : (
              labels.noReference
            )}
          </p>
        </Section>

        {/* Gold and silver */}
        <Section title={labels.metalsTitle} text={labels.metalsText}>
          <div role="group" aria-label={labels.unitLabel} className="mb-4 flex gap-2">
            {(["tola", "gram"] as const).map((u) => (
              <button key={u} type="button" aria-pressed={form.unit === u} onClick={() => set({ unit: u })} className="chip">
                {u === "tola" ? labels.tolaName : labels.gramName}
              </button>
            ))}
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <MoneyField label={labels.goldWeight} value={form.gold} onChange={(v) => set({ gold: v })} suffix={unitLabel} />
            <MoneyField label={labels.silverWeight} value={form.silver} onChange={(v) => set({ silver: v })} suffix={unitLabel} />
          </div>
          <p className="mt-3 text-xs text-muted">{fill(labels.tolaNote, { g: nf2.format(TOLA_GRAMS) })}</p>
        </Section>

        <Section title={labels.moneyTitle} text={labels.moneyText}>
          <FieldGrid keys={MONEY_FIELDS} form={form} set={set} labels={labels} />
        </Section>
        <Section title={labels.businessTitle} text={labels.businessText}>
          <FieldGrid keys={BUSINESS_FIELDS} form={form} set={set} labels={labels} />
        </Section>
        <Section title={labels.liabilitiesTitle} text={labels.liabilitiesText}>
          <FieldGrid keys={LIABILITY_FIELDS} form={form} set={set} labels={labels} />
        </Section>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-xs text-muted">{labels.privacy}</p>
          <button
            type="button"
            onClick={() => setForm({ ...EMPTY, goldPrice: form.goldPrice, silverPrice: form.silverPrice })}
            className="chip"
          >
            {labels.clear}
          </button>
        </div>
      </form>

      {/* Result */}
      <aside id="zakat-result" aria-labelledby="zakat-result-title" className="scroll-mt-24 lg:sticky lg:top-24 lg:self-start">
        <div className="zakat-result rounded-3xl p-5 text-cream-100 sm:p-6">
          <h2 id="zakat-result-title" className="text-sm font-semibold text-cream-100/80">
            {labels.zakatDue}
          </h2>
          <p className="font-heading mt-1 text-4xl font-bold text-gold-300" aria-live="polite">
            {rs(result.due)}
          </p>
          <p className="mt-2 text-sm leading-relaxed text-cream-100/90">{statusLine}</p>

          <dl className="mt-5 space-y-2 border-t border-white/10 pt-4 text-sm">
            <Row label={fill(labels.goldRow, { n: nf2.format(result.goldTola) })} value={rs(result.goldValue)} />
            <Row label={fill(labels.silverRow, { n: nf2.format(result.silverTola) })} value={rs(result.silverValue)} />
            <Row label={labels.moneyTitle} value={rs(result.money)} />
            <Row label={labels.businessTitle} value={rs(result.business)} />
            <Row label={labels.totalAssets} value={rs(result.assets)} strong />
            <Row label={labels.minusLiabilities} value={`− ${rs(result.liabilities)}`} />
            <Row label={labels.netWealth} value={rs(result.net)} strong />
            <Row
              label={result.nisabBasis === "gold" ? labels.nisabGold : labels.nisabSilver}
              value={result.nisab === null ? "—" : rs(result.nisab)}
            />
          </dl>
          <p className="mt-3 text-xs leading-relaxed text-cream-100/75">
            {result.nisabBasis === "gold"
              ? fill(labels.nisabGoldWhy, { t: nf2.format(NISAB_GOLD_TOLA) })
              : fill(labels.nisabSilverWhy, { t: nf2.format(NISAB_SILVER_TOLA) })}
          </p>
        </div>

        <div className="mt-4 rounded-2xl bg-brand-500/10 p-4 text-xs leading-relaxed text-muted">
          <p>{labels.hawl}</p>
          <p className="mt-2 font-semibold text-ink">{labels.review}</p>
        </div>
      </aside>

      {/* Phones: the amount stays in view while filling the form. */}
      <a
        href="#zakat-result"
        className="fixed inset-x-3 bottom-[max(0.75rem,env(safe-area-inset-bottom))] z-40 flex min-h-12 items-center justify-between gap-3 rounded-full border border-gold-400/30 bg-brand-900/95 px-5 text-cream-100 shadow-lg backdrop-blur lg:hidden"
      >
        <span className="text-sm text-cream-100/80">{labels.zakatDue}</span>
        <span className="font-bold text-gold-300">{rs(result.due)}</span>
      </a>
    </div>
  );
}

function Section({ title, text, children }: { title: string; text: string; children: ReactNode }) {
  const id = useId();
  return (
    <section aria-labelledby={id} className="glass rounded-3xl p-5 sm:p-6">
      <h2 id={id} className="font-heading text-2xl font-bold text-ink">
        {title}
      </h2>
      <p className="mt-1 mb-4 text-sm leading-relaxed text-muted">{text}</p>
      {children}
    </section>
  );
}

function FieldGrid<K extends MoneyKey>({
  keys,
  form,
  set,
  labels,
}: {
  keys: readonly K[];
  form: Form;
  set: (patch: Partial<Form>) => void;
  labels: ZakatLabels;
}) {
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      {keys.map((k) => (
        <MoneyField
          key={k}
          label={labels.fields[k].label}
          hint={labels.fields[k].hint}
          value={form[k] ?? ""}
          onChange={(v) => set({ [k]: v } as Partial<Form>)}
          prefix={labels.rs}
        />
      ))}
    </div>
  );
}

/** A number box with "Rs" in front or a unit after; accepts Urdu/Arabic digits and commas. */
function MoneyField({
  label,
  hint,
  value,
  onChange,
  prefix,
  suffix,
}: {
  label: string;
  hint?: string;
  value: string;
  onChange: (v: string) => void;
  prefix?: string;
  suffix?: string;
}) {
  const id = useId();
  const invalid = value.trim() !== "" && parse(value) === undefined;
  return (
    <div>
      <label htmlFor={id} className="block text-sm font-semibold text-ink">
        {label}
      </label>
      {hint && (
        <p id={`${id}-hint`} className="mt-0.5 text-xs leading-relaxed text-muted">
          {hint}
        </p>
      )}
      <div dir="ltr" className="relative mt-1.5">
        {prefix && (
          <span aria-hidden="true" className="pointer-events-none absolute start-4 top-1/2 -translate-y-1/2 text-sm text-muted">
            {prefix}
          </span>
        )}
        <input
          id={id}
          type="text"
          inputMode="decimal"
          autoComplete="off"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          // Tidy the number on leaving the box: "400000" → "400,000" (weights keep their decimals).
          onBlur={() => {
            const x = parse(value);
            if (x !== undefined) onChange(GROUPED.format(x));
          }}
          aria-describedby={hint ? `${id}-hint` : undefined}
          aria-invalid={invalid || undefined}
          placeholder="0"
          className={`field-input tabular-nums ${prefix ? "ps-12" : ""} ${suffix ? "pe-16" : ""}`}
        />
        {suffix && (
          <span aria-hidden="true" className="pointer-events-none absolute end-4 top-1/2 -translate-y-1/2 text-sm text-muted">
            {suffix}
          </span>
        )}
      </div>
    </div>
  );
}

function Row({ label, value, strong }: { label: string; value: string; strong?: boolean }) {
  return (
    <div className="flex items-baseline justify-between gap-3">
      <dt className={strong ? "font-semibold" : "text-cream-100/80"}>{label}</dt>
      <dd className={`shrink-0 tabular-nums ${strong ? "font-bold" : ""}`}>{value}</dd>
    </div>
  );
}
