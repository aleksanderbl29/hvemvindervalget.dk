export function formatShare(value: number): string {
  return `${value.toLocaleString("da-DK", { minimumFractionDigits: 1, maximumFractionDigits: 1 })} %`;
}

export function formatPollDate(value: string): string {
  return new Date(value).toLocaleDateString("da-DK", {
    day: "numeric", month: "long", year: "numeric", timeZone: "UTC",
  });
}
