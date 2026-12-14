import { cacheLife } from "next/cache";
import { TOLA_GRAMS } from "@/lib/zakat";

/**
 * Today's gold and silver prices in PKR, for the Zakat calculator.
 * Source: fawazahmed0/exchange-api (CC0, no key, updated daily), which gives the international market rate
 * per troy ounce (XAU, XAG). Local bullion rates in Pakistan are usually somewhat higher; the calculator says
 * so and lets visitors change the price. See docs/SOURCES.md §4.6.
 * Cached for hours and shared by every visitor, so visitors' browsers never call the source themselves.
 */
const TROY_OUNCE_GRAMS = 31.1034768;
const SOURCES = [
  (metal: string) => `https://cdn.jsdelivr.net/npm/@fawazahmed0/currency-api@latest/v1/currencies/${metal}.min.json`,
  (metal: string) => `https://latest.currency-api.pages.dev/v1/currencies/${metal}.min.json`, // the source's fallback
];

export type MetalPrices = {
  /** PKR per tola: gold (24k) and silver. */
  goldTola: number;
  silverTola: number;
  /** The day the rates are for (YYYY-MM-DD). */
  asOf: string;
};

/** PKR per troy ounce of `metal`, and the date, from the first source that answers. */
async function pkrPerOunce(metal: "xau" | "xag"): Promise<{ pkr: number; date: string } | null> {
  for (const url of SOURCES) {
    try {
      const res = await fetch(url(metal), { signal: AbortSignal.timeout(8000) });
      if (!res.ok) continue;
      const data = (await res.json()) as { date?: string } & Record<string, { pkr?: number }>;
      const pkr = data[metal]?.pkr;
      if (typeof pkr === "number" && pkr > 0 && typeof data.date === "string") return { pkr, date: data.date };
    } catch {
      // Try the next source.
    }
  }
  return null;
}

async function getMetalPrices(): Promise<MetalPrices | null> {
  "use cache";
  cacheLife("hours");
  const [gold, silver] = await Promise.all([pkrPerOunce("xau"), pkrPerOunce("xag")]);
  if (!gold || !silver) return null;
  const perTola = (pkrPerOunce: number) => Math.round((pkrPerOunce / TROY_OUNCE_GRAMS) * TOLA_GRAMS);
  return { goldTola: perTola(gold.pkr), silverTola: perTola(silver.pkr), asOf: gold.date < silver.date ? gold.date : silver.date };
}

export async function GET() {
  const prices = await getMetalPrices();
  // null when the source can't be reached: visitors then type today's price themselves.
  return Response.json(prices);
}
