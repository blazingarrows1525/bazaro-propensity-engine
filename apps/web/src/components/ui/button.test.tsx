import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { ArrowLink } from "./arrow-link";
import { Button, buttonClass } from "./button";

afterEach(cleanup);

describe("Button states", () => {
  it("a busy button is disabled, says so to assistive tech, and shows a spinner", () => {
    render(<Button busy>Checking…</Button>);
    const b = screen.getByRole("button", { name: "Checking…" });
    expect(b).toBeDisabled();
    expect(b).toHaveAttribute("aria-busy", "true");
    expect(b.querySelector("svg[data-busy-icon]")).not.toBeNull();
  });

  it("an idle button has no busy marker", () => {
    render(<Button>Check again</Button>);
    expect(screen.getByRole("button", { name: "Check again" })).not.toHaveAttribute("aria-busy");
  });

  it("buttons have a pressed state and a group for the arrow nudge", () => {
    const c = buttonClass("primary");
    expect(c).toContain("active:translate-y-px");
    expect(c).toContain("group/btn");
  });
});

describe("ArrowLink", () => {
  it("is a link with its text and a nudging arrow", () => {
    render(<ArrowLink href="/app/explainability">See the explanations</ArrowLink>);
    const link = screen.getByRole("link", { name: "See the explanations" });
    expect(link).toHaveAttribute("href", "/app/explainability");
    expect(link.querySelector("svg.nudge")).not.toBeNull();
  });
});
