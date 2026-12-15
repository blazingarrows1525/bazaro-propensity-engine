import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { describePart, LineageDiagram, relatedParts } from "./lineage";

describe("what is connected to a part", () => {
  it("follows the lineage both ways and stays on its own branch", () => {
    expect([...relatedParts("a-labels")].sort()).toEqual(["a-features", "a-labels", "canonical", "raw"]);
    expect([...relatedParts("b-labels")].sort()).toEqual(["b-labels", "canonical", "households", "process", "raw"]);
  });

  it("never connects the external study to project data", () => {
    expect([...relatedParts("x5")]).toEqual(["x5"]);
    for (const id of ["raw", "canonical", "a-labels", "b-labels", "process"]) expect(relatedParts(id)).not.toContain("x5");
    expect(describePart("x5")).not.toMatch(/Made from|Feeds/);
  });

  it("says in words what feeds a part and what it feeds", () => {
    expect(describePart("households")).toMatch(/Made from: Canonical layer\. Feeds: Target B labels\.$/);
    expect(describePart("b-labels")).toMatch(/Made from: Real households \+ behaviour and Membership process\.$/);
  });
});

it("choosing a part shows its sentence, and each button carries it as a description", () => {
  render(<LineageDiagram />);
  const button = screen.getByRole("button", { name: /Canonical layer/ });
  expect(button).toHaveAccessibleDescription(describePart("canonical"));
  fireEvent.click(button);
  expect(screen.getAllByText(describePart("canonical")).length).toBeGreaterThan(1);
});
