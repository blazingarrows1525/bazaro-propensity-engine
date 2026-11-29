import { cleanup, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { ArchitectureDiagram } from "./architecture";

afterEach(cleanup);

describe("architecture diagram", () => {
  it("splits the private-network label so it fits between the two boxes (G-01)", () => {
    const { container } = render(<ArchitectureDiagram />);
    const texts = [...container.querySelectorAll("svg text")];
    expect(texts.some((t) => t.textContent === "private network")).toBe(false);
    for (const word of ["private", "network"]) {
      const t = texts.find((el) => el.textContent === word);
      expect(t).toBeDefined();
      expect(t!.getAttribute("text-anchor")).toBe("middle");
    }
  });

  it("has a stacked list version for phones with the same five parts in order (G-02)", () => {
    render(<ArchitectureDiagram />);
    const list = screen.getByRole("list", { name: "System architecture" });
    const titles = within(list)
      .getAllByRole("listitem")
      .map((li) => li.querySelector("[data-node-title]")?.textContent);
    expect(titles).toEqual(["Browser", "Next.js web (apps/web)", "FastAPI (scoring)", "Model artifacts", "Streamlit (legacy)"]);
  });
});
