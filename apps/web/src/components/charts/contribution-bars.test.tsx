import { render, screen } from "@testing-library/react";
import { expect, it } from "vitest";
import { ContributionBars } from "./contribution-bars";

const rows = [
  { feature: "up", value: 3, contribution: 0.4, direction: "raises" as const },
  { feature: "down", value: null, contribution: -0.2, direction: "lowers" as const },
];

it("says direction in words, names a missing input, and scales bars to the largest contribution", () => {
  const { container } = render(<ContributionBars caption="c" tone="a" rows={rows} />);
  const [up, down] = screen.getAllByRole("listitem");
  expect(up).toHaveTextContent(/up= 3.*raises the score/);
  expect(down).toHaveTextContent(/down= missing.*lowers the score/);
  const widths = [...container.querySelectorAll<HTMLElement>("[data-bar]")].map((b) => b.style.width);
  expect(widths).toEqual(["50%", "25%"]);
});

it("does not colour a lower score as a warning", () => {
  const { container } = render(<ContributionBars caption="c" tone="a" rows={rows} />);
  expect(container.innerHTML).not.toMatch(/warning|danger|gold/);
});

it("draws nothing odd when every contribution is zero", () => {
  const { container } = render(<ContributionBars caption="c" tone="b" rows={[{ ...rows[0]!, contribution: 0 }]} />);
  expect(container.querySelector<HTMLElement>("[data-bar]")!.style.width).toBe("0%");
});
