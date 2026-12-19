import { INTL_LOCALE, type Locale } from "./locales";

/**
 * A calendar date (`YYYY-MM-DD`) as long text, for example "31 December 2026". The date has no time
 * of day, so it is read and written in UTC and never shifts with the server's time zone.
 */
export function formatIsoDate(iso: string, lang: Locale): string {
  const date = new Date(`${iso}T00:00:00Z`);
  if (Number.isNaN(date.getTime())) return iso;
  return new Intl.DateTimeFormat(INTL_LOCALE[lang], { dateStyle: "long", timeZone: "UTC" }).format(date);
}
