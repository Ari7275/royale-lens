/** Parse Clash Royale API datetime: YYYYMMDDTHHmmss.sssZ */
export function parseApiDate(value: string): Date {
  const match = /^(\d{4})(\d{2})(\d{2})T(\d{2})(\d{2})(\d{2})(?:\.(\d{1,3}))?Z$/.exec(value);
  if (!match) {
    const fallback = new Date(value);
    if (Number.isNaN(fallback.getTime())) {
      throw new Error(`Unrecognized API date: ${value}`);
    }
    return fallback;
  }

  const [, year, month, day, hour, minute, second, ms = "0"] = match;
  return new Date(
    Date.UTC(
      Number(year),
      Number(month) - 1,
      Number(day),
      Number(hour),
      Number(minute),
      Number(second),
      Number(ms.padEnd(3, "0")),
    ),
  );
}

export function toIso(date: Date): string {
  return date.toISOString();
}

export function formatCoveragePeriod(startIso: string | null, endIso: string | null): string {
  if (!startIso || !endIso) {
    return "No battles recorded yet";
  }
  return `${startIso} → ${endIso}`;
}
