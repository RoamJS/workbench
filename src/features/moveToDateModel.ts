// Pure date resolution for "Move Block(s) - DNP (mbdnp)". No Roam APIs here so
// it can be unit tested; the natural-language parser is passed in.

export type NlpParser = (text: string, ref: Date) => Date | null;

const startOfDay = (d: Date) =>
  new Date(d.getFullYear(), d.getMonth(), d.getDate());

const addDays = (d: Date, n: number) =>
  new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);

const addMonths = (d: Date, n: number) => {
  const target = new Date(d.getFullYear(), d.getMonth() + n, 1);
  const lastDay = new Date(
    target.getFullYear(),
    target.getMonth() + 1,
    0
  ).getDate();
  target.setDate(Math.min(d.getDate(), lastDay));
  return target;
};

const OFFSET_REGEX =
  /^([+-])\s*(\d+)\s*(d|days?|w|weeks?|m|months?|y|years?)?$/i;

/**
 * Resolve what the user typed to a local-midnight date.
 *
 * - empty → tomorrow
 * - `+10`, `+10d`, `-3`, `+2w`, `+1m`, `+1y` → offset from today
 * - anything else → the natural-language parser ("dec 10", "next friday")
 *
 * Returns null when the input can't be read, so the caller can refuse it
 * instead of falling back to today.
 */
export const resolveMoveDate = ({
  input,
  nlp,
  now = new Date(),
}: {
  input: string;
  nlp: NlpParser;
  now?: Date;
}): Date | null => {
  const today = startOfDay(now);
  const text = input.trim();
  if (!text) return addDays(today, 1);

  const offset = OFFSET_REGEX.exec(text);
  if (offset) {
    const n = Number(offset[2]) * (offset[1] === "-" ? -1 : 1);
    const unit = (offset[3] || "d")[0].toLowerCase();
    if (unit === "w") return addDays(today, n * 7);
    if (unit === "m") return addMonths(today, n);
    if (unit === "y") return addMonths(today, n * 12);
    return addDays(today, n);
  }

  const parsed = nlp(text, now);
  return parsed ? startOfDay(parsed) : null;
};

const WEEKDAYS = [
  "Sunday",
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
];

/** "Wednesday, tomorrow" / "Friday, in 10 days" / "Monday, 3 days ago". */
export const describeMoveDate = (date: Date, now = new Date()) => {
  const days = Math.round(
    (startOfDay(date).getTime() - startOfDay(now).getTime()) / 86400000
  );
  const relative =
    days === 0
      ? "today"
      : days === 1
      ? "tomorrow"
      : days === -1
      ? "yesterday"
      : days > 0
      ? `in ${days} days`
      : `${-days} days ago`;
  return `${WEEKDAYS[date.getDay()]}, ${relative}`;
};
