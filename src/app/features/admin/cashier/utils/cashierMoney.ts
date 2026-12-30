const currency = new Intl.NumberFormat("es-MX", { style: "currency", currency: "MXN" });

export function formatCash(cents: number) {
  return currency.format(cents / 100);
}

export function parseCash(value: string): number | null {
  const match = /^(\d{1,10})(?:[.,](\d{1,2}))?$/.exec(value.trim());
  if (!match) return null;
  return Number(match[1]) * 100 + Number((match[2] ?? "").padEnd(2, "0"));
}
