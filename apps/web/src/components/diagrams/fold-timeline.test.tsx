import { render, screen } from "@testing-library/react";
import { expect, it } from "vitest";
import { FoldTimeline } from "./fold-timeline";

it("states every fold's days in words, not only by position", () => {
  render(
    <FoldTimeline
      days={100}
      rows={[{ name: "T", tone: "b", folds: [{ name: "Train", from: 10, to: 20, until: 30 }, { name: "Test", from: 50, to: 50, until: 60 }] }]}
    />,
  );
  expect(screen.getByRole("img")).toHaveAccessibleName("T: Train days 10 to 20, Test days 50 to 50.");
});
