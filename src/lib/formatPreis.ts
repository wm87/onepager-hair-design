const eurFormatter = new Intl.NumberFormat("de-DE", {
  style: "currency",
  currency: "EUR",
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

export function formatPreis(wert: number | string | undefined | null): string {
  if (wert === undefined || wert === null || wert === "") {
    return "–";
  }
  if (typeof wert === "number") {
    return eurFormatter.format(wert);
  }
  return wert;
}
