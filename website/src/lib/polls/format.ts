export function formatShare(value: number): string {
  return `${value.toLocaleString("da-DK", { minimumFractionDigits: 1, maximumFractionDigits: 1 })}\u00a0%`;
}

/** A change in percentage points with an explicit sign, e.g. "+1,2" or "−8,4". */
export function formatPoints(value: number): string {
  const rounded = Math.round(value * 10) / 10;
  const text = Math.abs(rounded).toLocaleString("da-DK", { minimumFractionDigits: 1, maximumFractionDigits: 1 });
  return rounded > 0 ? `+${text}` : rounded < 0 ? `−${text}` : text;
}

export function formatPollDate(value: string): string {
  return new Date(value).toLocaleDateString("da-DK", {
    day: "numeric", month: "long", year: "numeric", timeZone: "UTC",
  });
}

export function formatShortDate(value: string): string {
  return new Date(value).toLocaleDateString("da-DK", {
    day: "numeric", month: "short", year: "numeric", timeZone: "UTC",
  });
}
