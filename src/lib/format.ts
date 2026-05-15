export type CurrencyCode = "INR" | "USD" | "EUR" | "GBP" | "AED";

export function formatMoney(
  value: number,
  currency: CurrencyCode,
  decimals = 0
): string {
  const safeValue = Number.isFinite(value) ? value : 0;
  const locale = currency === "INR" ? "en-IN" : "en-US";
  return new Intl.NumberFormat(locale, {
    style: "currency",
    currency,
    maximumFractionDigits: decimals,
    minimumFractionDigits: decimals,
  }).format(safeValue);
}

export function formatINR(value: number, decimals = 0): string {
  return formatMoney(value, "INR", decimals);
}

export function formatNumber(value: number, decimals = 0): string {
  const safeValue = Number.isFinite(value) ? value : 0;
  return new Intl.NumberFormat("en-IN", {
    maximumFractionDigits: decimals,
    minimumFractionDigits: decimals,
  }).format(safeValue);
}

export function formatTenure(months: number): string {
  if (!Number.isFinite(months) || months <= 0) {
    return "0 mos";
  }

  const years = Math.floor(months / 12);
  const remainingMonths = Math.round(months % 12);

  if (years === 0) {
    return `${remainingMonths} mos`;
  }

  if (remainingMonths === 0) {
    return `${years} yrs`;
  }

  return `${years} yrs ${remainingMonths} mos`;
}
