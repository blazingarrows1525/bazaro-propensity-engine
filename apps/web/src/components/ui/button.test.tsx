import { cleanup, render, screen } from "@testing-library/react";
import { readFileSync } from "node:fs";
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
    // raised keys: pressing one pushes it down onto its edge (.key in globals.css)
    const pressed = /\.key:active:not\(:disabled\) \{([^}]*)\}/.exec(readFileSync("src/app/globals.css", "utf8"))?.[1];
    expect(pressed).toMatch(/transform: translateY\(calc\(var\(--depth\)/);
    for (const v of ["primary", "secondary", "ink"] as const) expect(buttonClass(v).split(" ")).toContain("key");
    expect(buttonClass("ghost")).toContain("active:bg-border-subtle");
    for (const v of ["primary", "secondary", "ink", "ghost"] as const) expect(buttonClass(v)).toContain("group/btn");
  });
});

describe("busy buttons keep keyboard focus (Chromium moves focus to <body> from a disabled button)", () => {
  it("gets focus back when the request settles", () => {
    const { rerender } = render(<Button>Check again</Button>);
    const b = screen.getByRole("button");
    b.focus();
    rerender(<Button busy>Checking…</Button>);
    b.blur(); // what the browser's focus fix-up does to a focused element that becomes disabled
    expect(document.activeElement).toBe(document.body);
    rerender(<Button>Check again</Button>);
    expect(document.activeElement).toBe(b);
  });

  it("does not steal focus back if the visitor moved on meanwhile", () => {
    const { rerender } = render(
      <>
        <Button>Check again</Button>
        <input aria-label="elsewhere" />
      </>,
    );
    const b = screen.getByRole("button");
    b.focus();
    rerender(
      <>
        <Button busy>Checking…</Button>
        <input aria-label="elsewhere" />
      </>,
    );
    screen.getByRole("textbox", { name: "elsewhere" }).focus();
    rerender(
      <>
        <Button>Check again</Button>
        <input aria-label="elsewhere" />
      </>,
    );
    expect(document.activeElement).toBe(screen.getByRole("textbox", { name: "elsewhere" }));
  });

  it("does not take focus it never had", () => {
    const { rerender } = render(<Button>Check again</Button>);
    rerender(<Button busy>Checking…</Button>);
    rerender(<Button>Check again</Button>);
    expect(document.activeElement).toBe(document.body);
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
