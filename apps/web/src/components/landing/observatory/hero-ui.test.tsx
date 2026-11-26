import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { HeroControls } from "./hero-controls";
import { StopButtons } from "./stop-buttons";
import { StopList, StopNote } from "./stop-note";

afterEach(cleanup);

describe("StopButtons", () => {
  const setup = (active = 0) => {
    const onSelect = vi.fn();
    render(<StopButtons active={active} explored={[0]} onSelect={onSelect} register={() => {}} />);
    return { onSelect, group: screen.getByRole("group", { name: "Signal Observatory tour stops" }) };
  };

  it("names all five stops and marks the active one", () => {
    const { group } = setup(2);
    const buttons = within(group).getAllByRole("button");
    expect(buttons).toHaveLength(5);
    expect(within(group).getByRole("button", { name: "Stop 3 of 5: Understand" })).toHaveAttribute("aria-pressed", "true");
    expect(buttons.filter((b) => b.getAttribute("aria-pressed") === "true")).toHaveLength(1);
  });

  it("each button's visible text is part of its accessible name (WCAG 2.5.3)", () => {
    const { group } = setup(2);
    for (const b of within(group).getAllByRole("button")) {
      expect(b.getAttribute("aria-label")).toContain(b.textContent ?? "\u0000");
      expect(b.textContent).toMatch(/^[1-5]$/);
    }
  });

  it("arrow keys move between stops and Enter chooses one", () => {
    const { onSelect, group } = setup();
    const first = within(group).getByRole("button", { name: "Stop 1 of 5: Observe" });
    first.focus();
    fireEvent.keyDown(first, { key: "ArrowRight" });
    fireEvent.keyDown(document.activeElement!, { key: "ArrowRight" });
    expect(document.activeElement).toHaveAccessibleName("Stop 3 of 5: Understand");
    fireEvent.click(document.activeElement!);
    expect(onSelect).toHaveBeenCalledWith(2);
  });

  it("ArrowLeft from the first stop wraps to the last", () => {
    const { group } = setup();
    const first = within(group).getByRole("button", { name: "Stop 1 of 5: Observe" });
    first.focus();
    fireEvent.keyDown(first, { key: "ArrowLeft" });
    expect(document.activeElement).toHaveAccessibleName("Stop 5 of 5: Decide");
  });
});

describe("HeroControls", () => {
  it("shows progress and toggles pause", () => {
    const onTogglePause = vi.fn();
    const onReset = vi.fn();
    const { rerender } = render(<HeroControls exploredCount={2} paused={false} onTogglePause={onTogglePause} onReset={onReset} />);
    expect(screen.getByText("2 of 5 explored")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Pause" }));
    expect(onTogglePause).toHaveBeenCalledTimes(1);
    rerender(<HeroControls exploredCount={2} paused onTogglePause={onTogglePause} onReset={onReset} />);
    expect(screen.getByRole("button", { name: "Play" })).toHaveAttribute("aria-pressed", "true");
    fireEvent.click(screen.getByRole("button", { name: "Reset" }));
    expect(onReset).toHaveBeenCalledTimes(1);
  });
});

describe("StopNote", () => {
  it("shows provenance at Estimate and no slider", () => {
    render(<StopNote active={3} cut={0} onCut={() => {}} />);
    expect(screen.getByText("REAL")).toBeInTheDocument();
    expect(screen.getByText("SYNTHETIC")).toBeInTheDocument();
    expect(screen.queryByRole("slider")).toBeNull();
  });

  it("shows the cut-off slider in words, and the caveat, at Decide", () => {
    const onCut = vi.fn();
    render(<StopNote active={4} cut={0} onCut={onCut} />);
    const slider = screen.getByRole("slider", { name: "Move the cut-off" });
    expect(slider).toHaveAttribute("aria-valuetext", "Top of each ranking only");
    fireEvent.change(slider, { target: { value: "80" } });
    expect(onCut).toHaveBeenCalledWith(0.8);
    expect(screen.getByText(/Propensity is not uplift/)).toBeInTheDocument();
  });

  it("has neither slider nor caveat at Observe", () => {
    render(<StopNote active={0} cut={0} onCut={() => {}} />);
    expect(screen.getByText("Stop 1 of 5 · Observe")).toBeInTheDocument();
    expect(screen.queryByRole("slider")).toBeNull();
    expect(screen.queryByText(/Propensity is not uplift/)).toBeNull();
  });
});

describe("StopList", () => {
  it("lists the five stops in words", () => {
    render(<StopList />);
    const items = within(screen.getByRole("list", { name: "Signal Observatory stops" })).getAllByRole("listitem");
    expect(items).toHaveLength(5);
    expect(items[0]).toHaveTextContent("Observe: It starts with baskets.");
  });
});
