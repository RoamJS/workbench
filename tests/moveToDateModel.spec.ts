import { expect, test } from "@playwright/test";
import {
  describeMoveDate,
  resolveMoveDate,
} from "../src/features/moveToDateModel";

// Tuesday, December 1st, 2026, mid-afternoon.
const now = new Date(2026, 11, 1, 15, 30);
const ymd = (d: Date | null) =>
  d && `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
const nlpCalls: string[] = [];
const nlp = (text: string) => {
  nlpCalls.push(text);
  return text === "dec 10" ? new Date(2026, 11, 10, 12) : null;
};
const resolve = (input: string) => ymd(resolveMoveDate({ input, nlp, now }));

test("empty input means tomorrow", () => {
  expect(resolve("")).toBe("2026-12-2");
  expect(resolve("   ")).toBe("2026-12-2");
});

test("+N / -N offsets are handled without the NLP parser", () => {
  nlpCalls.length = 0;
  expect(resolve("+1")).toBe("2026-12-2");
  expect(resolve("+10")).toBe("2026-12-11");
  expect(resolve("+ 10")).toBe("2026-12-11");
  expect(resolve("+31")).toBe("2027-1-1");
  expect(resolve("-1")).toBe("2026-11-30");
  expect(resolve("+3 days")).toBe("2026-12-4");
  expect(resolve("+2w")).toBe("2026-12-15");
  expect(resolve("+1M")).toBe("2027-1-1");
  expect(resolve("+1y")).toBe("2027-12-1");
  expect(nlpCalls).toEqual([]);
});

test("+1m clamps to the end of a shorter month", () => {
  expect(
    ymd(resolveMoveDate({ input: "+1m", nlp, now: new Date(2027, 0, 31) }))
  ).toBe("2027-2-28");
});

test("other text goes to the NLP parser and is truncated to the day", () => {
  const date = resolveMoveDate({ input: "dec 10", nlp, now });
  expect(ymd(date)).toBe("2026-12-10");
  expect(date?.getHours()).toBe(0);
});

test("unparseable input is rejected, not turned into today", () => {
  expect(resolve("asdf")).toBeNull();
});

test("description names the weekday and distance", () => {
  expect(describeMoveDate(new Date(2026, 11, 2), now)).toBe(
    "Wednesday, tomorrow"
  );
  expect(describeMoveDate(new Date(2026, 11, 11), now)).toBe(
    "Friday, in 10 days"
  );
  expect(describeMoveDate(new Date(2026, 11, 1), now)).toBe("Tuesday, today");
});
