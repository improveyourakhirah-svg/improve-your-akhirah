/**
 * Zakat on wealth, worked out on the user's device (nothing is sent anywhere).
 *
 * The rules follow common Hanafi practice in Pakistan (see docs/SOURCES.md §4.6):
 * - Zakat is 2.5% of zakatable wealth, minus debts due now, once that reaches the nisab and a lunar year
 *   has passed since it first did.
 * - Nisab: 7.5 tola (87.48 g) of gold or 52.5 tola (612.36 g) of silver. If gold is the only zakatable
 *   asset, the gold nisab applies; with anything else (cash, silver, stock…), the lower silver nisab.
 * - Gold, jewellery included, counts by its full weight at the 24k price: in the Hanafi view, when gold makes
 *   up most of a piece (as in 18k–24k jewellery), the whole of it is treated as gold.
 * ⚠ Needs scholar review (rules, field descriptions), like other content we write.
 */

/** One tola in grams (the Indian/Pakistani tola, 180 grains). */
export const TOLA_GRAMS = 11.6638038;
export const NISAB_GOLD_TOLA = 7.5;
export const NISAB_SILVER_TOLA = 52.5;
export const ZAKAT_RATE = 0.025;
export type WeightUnit = "tola" | "gram";

/** Everything the user enters. Money in PKR; weights in `unit`; prices in PKR per tola. Missing = 0. */
export type ZakatInput = {
  unit: WeightUnit;
  /** 24k gold price per tola, and silver price per tola. */
  goldPrice?: number;
  silverPrice?: number;
  gold?: number;
  silver?: number;
  /** Money: cash and bank, savings set aside, foreign currency (in PKR), money lent that will be repaid, investments. */
  cash?: number;
  savings?: number;
  foreign?: number;
  lent?: number;
  investments?: number;
  /** Business: stock for sale (at sale value) and property or plots bought to resell. */
  stock?: number;
  resale?: number;
  /** Due now: debts and unpaid purchases, this year's loan instalments, wages, bills, rent and taxes. */
  debts?: number;
  instalments?: number;
  wages?: number;
  bills?: number;
};

export type ZakatResult = {
  /** Value of each kind of wealth, PKR. */
  goldValue: number;
  silverValue: number;
  money: number;
  business: number;
  assets: number;
  liabilities: number;
  net: number;
  /** Which nisab applies, and its value in PKR (null while the price it needs is missing). */
  nisabBasis: "gold" | "silver";
  nisab: number | null;
  /** Gold and silver, in tola. */
  goldTola: number;
  silverTola: number;
  status: "empty" | "needPrices" | "below" | "due";
  due: number;
};

const n = (x: number | undefined) => (x && Number.isFinite(x) && x > 0 ? x : 0);
const toTola = (w: number, unit: WeightUnit) => (unit === "tola" ? w : w / TOLA_GRAMS);

export function calculateZakat(input: ZakatInput): ZakatResult {
  const goldTola = toTola(n(input.gold), input.unit);
  const silverTola = toTola(n(input.silver), input.unit);
  const goldPrice = n(input.goldPrice);
  const silverPrice = n(input.silverPrice);

  const goldValue = goldTola * goldPrice;
  const silverValue = silverTola * silverPrice;
  const money = n(input.cash) + n(input.savings) + n(input.foreign) + n(input.lent) + n(input.investments);
  const business = n(input.stock) + n(input.resale);
  const assets = goldValue + silverValue + money + business;
  const liabilities = n(input.debts) + n(input.instalments) + n(input.wages) + n(input.bills);
  const net = Math.max(0, assets - liabilities);

  const onlyGold = goldTola > 0 && silverTola === 0 && money === 0 && business === 0;
  const nisabBasis = onlyGold ? "gold" : "silver";
  const nisab = onlyGold ? (goldPrice ? NISAB_GOLD_TOLA * goldPrice : null) : silverPrice ? NISAB_SILVER_TOLA * silverPrice : null;

  const hasAnything = goldTola > 0 || silverTola > 0 || money > 0 || business > 0;
  const missingPrice = (goldTola > 0 && !goldPrice) || (silverTola > 0 && !silverPrice) || nisab === null;

  let status: ZakatResult["status"];
  if (!hasAnything) status = "empty";
  else if (missingPrice) status = "needPrices";
  else status = net >= nisab! ? "due" : "below";

  return {
    goldValue,
    silverValue,
    money,
    business,
    assets,
    liabilities,
    net,
    nisabBasis,
    nisab,
    goldTola,
    silverTola,
    status,
    due: status === "due" ? Math.round(net * ZAKAT_RATE) : 0,
  };
}
