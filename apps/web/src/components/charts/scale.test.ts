import { describe, expect, it } from "vitest";
import eda from "@/data/generated/eda.json";
import { dateOf, onRamp, PLUMS, RAMP, ramp, ticks, usdShort } from "./scale";

const lum = (rgb: string) => {
  const c = rgb.match(/\d+/g)!.map((v) => Number(v) / 255).map((x) => (x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4));
  return 0.2126 * c[0]! + 0.7152 * c[1]! + 0.0722 * c[2]!;
};

describe("EDA chart helpers", () => {
  it("gives a day the same inferred date as the Python side", () => {
    expect(dateOf(1).text).toBe("Wed 23 Mar");
    expect(dateOf(278)).toMatchObject({ month: 12, date: 25 });
    expect(dateOf(643)).toMatchObject({ month: 12, date: 25 });
    expect(dateOf(247).text).toBe("Thu 24 Nov");
    expect(dateOf(611).text).toBe("Thu 23 Nov");
    expect(dateOf(1)).toMatchObject({ month: eda.calendar.first_day.month, date: eda.calendar.first_day.day });
    // the week a day falls in starts on Monday, as in the calendar grid
    expect(["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].indexOf(dateOf(1).weekday)).toBe(eda.calendar.offset);
  });

  it("picks clean axis steps that reach the top value", () => {
    expect(ticks(113_000)).toEqual([0, 50_000, 100_000, 150_000]);
    expect(ticks(0.73)).toEqual([0, 0.2, 0.4, 0.6, 0.8]);
    expect(ticks(120, 4, 80)).toEqual([80, 90, 100, 110, 120]);
    expect(usdShort(80_000)).toBe("$80K");
    expect(usdShort(1_500_000)).toBe("$1.5M");
  });

  it.each([["blue, for real data", RAMP], ["plum, for simulated data", PLUMS]])("numbers printed on the heat colours stay readable everywhere on the scale (%s)", (_, steps) => {
    for (let t = 0; t <= 1.0001; t += 0.02) {
      const [bg, fg] = [lum(ramp(t, steps)), lum(onRamp(t, steps) === "#ffffff" ? "255 255 255" : "3 4 15")];
      const ratio = (Math.max(bg, fg) + 0.05) / (Math.min(bg, fg) + 0.05);
      expect(ratio, `t=${t.toFixed(2)}`).toBeGreaterThanOrEqual(4.5);
    }
  });
});
