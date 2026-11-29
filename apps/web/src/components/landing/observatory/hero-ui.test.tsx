import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { HeroControls } from "./hero-controls";
import { StopButtons } from "./stop-buttons";
import { StopList, StopNote } from "./stop-note";
import { DecideCut } from "../decide-cut";
import { ObservatoryProvider, useObservatory } from "./observatory-context";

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
    // the label names the action, so the button carries no pressed state: a paused hero must not read
    // "Play, toggle button, pressed" (WAI-ARIA APG: a toggle's label does not change with its state)
    expect(screen.getByRole("button", { name: "Pause" })).not.toHaveAttribute("aria-pressed");
    fireEvent.click(screen.getByRole("button", { name: "Pause" }));
    expect(onTogglePause).toHaveBeenCalledTimes(1);
    rerender(<HeroControls exploredCount={2} paused onTogglePause={onTogglePause} onReset={onReset} />);
    expect(screen.getByRole("button", { name: "Play" })).not.toHaveAttribute("aria-pressed");
    fireEvent.click(screen.getByRole("button", { name: "Reset" }));
    expect(onReset).toHaveBeenCalledTimes(1);
  });
});

describe("StopNote", () => {
  it("shows provenance at Estimate and no slider", () => {
    render(<StopNote active={3} />);
    expect(screen.getByText("REAL")).toBeInTheDocument();
    expect(screen.getByText("SYNTHETIC")).toBeInTheDocument();
    expect(screen.queryByRole("slider")).toBeNull();
  });

  it("is only a caption at Decide: the slider and caveat live in the Decide chapter", () => {
    const { container } = render(<StopNote active={4} />);
    expect(screen.getByText("Rank first, then choose how far down to go.")).toBeInTheDocument();
    expect(screen.queryByRole("slider")).toBeNull();
    expect(screen.queryByText(/Propensity is not uplift/)).toBeNull();
    expect(container.firstElementChild).toHaveClass("min-h-[9.5rem]");
  });

  it("is not a live region: passive scrolling must not talk over the chapter being read", () => {
    const { container } = render(<StopNote active={2} />);
    expect(container.querySelector("[aria-live]")).toBeNull();
  });

  it("names the stop at Observe", () => {
    render(<StopNote active={0} />);
    expect(screen.getByText("Stop 1 of 5 · Observe")).toBeInTheDocument();
  });
});

function CutProbe() {
  const { cut } = useObservatory();
  return <output data-testid="cut">{cut}</output>;
}

function AnnouncementProbe() {
  const { announcement, goToStop, dispatch } = useObservatory();
  return (
    <>
      <output data-testid="announcement">{announcement}</output>
      <button type="button" onClick={() => goToStop(2)}>
        button
      </button>
      <button type="button" onClick={() => dispatch({ type: "go", index: 3 })}>
        scroll
      </button>
    </>
  );
}

describe("stop announcements", () => {
  it("announce a stop chosen with a button, but not one set by scrolling", () => {
    render(
      <ObservatoryProvider initialWide>
        <AnnouncementProbe />
      </ObservatoryProvider>,
    );
    fireEvent.click(screen.getByRole("button", { name: "scroll" }));
    expect(screen.getByTestId("announcement")).toHaveTextContent(/^$/);
    fireEvent.click(screen.getByRole("button", { name: "button" }));
    expect(screen.getByTestId("announcement")).toHaveTextContent("Stop 3 of 5 · Understand: Every path can be explained.");
  });
});

describe("DecideCut", () => {
  it("renders no slider while the 3D view is not running", () => {
    render(
      <ObservatoryProvider initialLive={false} initialWide>
        <DecideCut />
      </ObservatoryProvider>,
    );
    expect(screen.queryByRole("slider")).toBeNull();
  });

  it("renders no slider on narrow screens, where the scene is out of view", () => {
    render(
      <ObservatoryProvider initialLive initialWide={false}>
        <DecideCut />
      </ObservatoryProvider>,
    );
    expect(screen.queryByRole("slider")).toBeNull();
  });

  it("moves the shared cut-off when the scene is live beside the chapters", () => {
    render(
      <ObservatoryProvider initialLive initialWide>
        <DecideCut />
        <CutProbe />
      </ObservatoryProvider>,
    );
    const slider = screen.getByRole("slider", { name: "Move the cut-off" });
    fireEvent.change(slider, { target: { value: "80" } });
    expect(slider).toHaveAttribute("aria-valuetext", "Deep into each ranking");
    expect(screen.getByTestId("cut")).toHaveTextContent("0.8");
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
