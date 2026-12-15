import { cleanup, render } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { BarList } from "./bar-list";

afterEach(cleanup);

const data = [
  { label: "cc_premium_spend_share_365_with_a_long_name", value: 0.4 },
  { label: "cust_tenure_days", value: 0.1 },
  { label: "never_seen", value: 0 },
];

describe("BarList", () => {
  it("shows every name whole and every value formatted", () => {
    const { container } = render(<BarList data={data} valueFormat="pct" tone="a" />);
    expect([...container.querySelectorAll("[data-bar-label]")].map((e) => e.textContent)).toEqual(data.map((d) => d.label));
    expect([...container.querySelectorAll("li")].map((e) => e.lastElementChild!.textContent)).toEqual(["40.0%", "10.0%", "0.0%"]);
  });

  it("draws lengths in proportion to the largest value", () => {
    const { container } = render(<BarList data={data} valueFormat="pct" tone="b" />);
    const share = [...container.querySelectorAll<HTMLElement>("[data-bar]")].map((e) => Number(e.style.getPropertyValue("--share")));
    expect(share).toEqual([1, 0.25, 0]);
  });

  it("survives a list of zeros", () => {
    const { container } = render(<BarList data={[{ label: "none", value: 0 }]} valueFormat="count" tone="a" code={false} />);
    expect(container.textContent).toBe("none0");
  });
});
