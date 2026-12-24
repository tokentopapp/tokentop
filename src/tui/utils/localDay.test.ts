import { afterEach, describe, expect, test } from "bun:test";
import { localDayStart } from "./localDay.ts";

const originalTz = process.env.TZ ?? "UTC";

afterEach(() => {
  process.env.TZ = originalTz;
});

describe("localDayStart", () => {
  test.each([
    ["America/New_York", "-04:00"],
    ["Asia/Kolkata", "+05:30"],
    ["Asia/Kathmandu", "+05:45"],
    ["UTC", "Z"],
  ])("a day runs from midnight to midnight in %s", (tz, offset) => {
    process.env.TZ = tz;
    const at = (time: string) => new Date(`2026-06-${time}${offset}`).getTime();

    expect(localDayStart(at("16T00:00:00"))).toBe(at("16T00:00:00"));
    expect(localDayStart(at("16T23:45:00"))).toBe(at("16T00:00:00"));
    expect(localDayStart(at("17T00:00:00"))).toBe(at("17T00:00:00"));
  });

  test("days back cross month ends", () => {
    process.env.TZ = "Asia/Kolkata";
    const now = new Date("2026-03-01T02:00:00+05:30").getTime();

    expect(localDayStart(now, 1)).toBe(new Date("2026-02-28T00:00:00+05:30").getTime());
  });

  test("days back neither skip nor repeat a day when the clocks change", () => {
    process.env.TZ = "America/New_York";
    const daysBefore = (now: string) =>
      [2, 1, 0].map((i) => new Date(localDayStart(new Date(now).getTime(), i)).getDate());

    // 23-hour day on March 8, 25-hour day on November 1
    expect(daysBefore("2026-03-09T00:30:00-04:00")).toEqual([7, 8, 9]);
    expect(daysBefore("2026-11-01T23:30:00-05:00")).toEqual([30, 31, 1]);
  });
});
