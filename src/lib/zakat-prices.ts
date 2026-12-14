import type { MetalPrices } from "@/app/api/metal-prices/route";

export type ZakatPrices = MetalPrices;

/** Today's market rates (PKR per tola) from our /api/metal-prices route; null if they can't be had. */
export async function latestZakatPrices(): Promise<ZakatPrices | null> {
  try {
    const res = await fetch("/api/metal-prices");
    if (!res.ok) return null;
    return (await res.json()) as ZakatPrices | null;
  } catch {
    return null;
  }
}
