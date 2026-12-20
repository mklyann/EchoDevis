const DAY = 24 * 60 * 60 * 1000;

function parse(value: string): Date {
  const [y, m, d] = value.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d));
}

function iso(date: Date): string {
  return date.toISOString().slice(0, 10);
}

export function todayIso(): string {
  const d = new Date();
  return iso(new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate())));
}

export function addDays(value: string, days: number): string {
  return iso(new Date(parse(value).getTime() + days * DAY));
}

export function daysBetween(from: string, to: string): number {
  return Math.round((parse(to).getTime() - parse(from).getTime()) / DAY);
}

export function formatDate(value: string): string {
  return parse(value).toLocaleDateString("fr-FR", { day: "numeric", month: "long", timeZone: "UTC" });
}

export function formatMonth(value: string): string {
  return parse(value).toLocaleDateString("fr-FR", { month: "short", year: "2-digit", timeZone: "UTC" });
}
