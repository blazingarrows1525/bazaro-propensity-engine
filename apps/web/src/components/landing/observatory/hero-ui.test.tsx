import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { HeroControls } from "./hero-controls";
import { PartTags } from "./part-tags";
import { OPEN_NOTE, StopList, StopNote } from "./stop-note";
import { StopRail } from "./stop-rail";
import { STOPS } from "./stops";
import { fmtPct } from "@/lib/format";
import { DecideCut } from "../decide-cut";
import { planner, targetA } from "@/lib/data";
import { ObservatoryProvider, useObservatory } from "./observatory-context";

afterEach(cleanup);

describe("StopRail", () => {
  const setup = (active = 0, explored = [0]) => {
    const onSelect = vi.fn();
    render(<StopRail active={active} explored={explored} onSelect={onSelect} />);
    return { onSelect, group: screen.getByRole("group", { name: "Signal Observatory tour stops" }) };
  };
  const stop = (group: HTMLElement, name: string) => within(group).getByRole("button", { name });

  it("names all five stops and marks the active one", () => {
    const { group } = setup(2);
    const buttons = within(group).getAllByRole("button");
    expect(buttons).toHaveLength(5);
    expect(stop(group, "Stop 3 of 5: Understand")).toHaveAttribute("aria-pressed", "true");
    expect(buttons.filter((b) => b.getAttribute("aria-pressed") === "true")).toHaveLength(1);
  });

  it("each button shows its name, which is part of its accessible name (WCAG 2.5.3)", () => {
    const { group } = setup(2);
    for (const [i, b] of within(group).getAllByRole("button").entries()) {
      expect(b.textContent).toBe(STOPS[i]!.label);
      expect(b.querySelector("[data-n]")?.getAttribute("data-n") ?? "tick").toMatch(/^([1-5]|tick)$/);
      expect(b.getAttribute("aria-label")).toContain(STOPS[i]!.label);
    }
  });

  it("ticks visited stops with a mark, not only a colour, and uses no gold for them", () => {
    const { group } = setup(2, [0, 1, 2]);
    expect(group.querySelectorAll("[data-visited-tick]")).toHaveLength(2); // the active stop keeps its number
    expect(group.innerHTML).not.toContain("gold");
  });

  it("arrow keys move between stops and Enter chooses one", () => {
    const { onSelect, group } = setup();
    const first = stop(group, "Stop 1 of 5: Observe");
    first.focus();
    fireEvent.keyDown(first, { key: "ArrowRight" });
    fireEvent.keyDown(document.activeElement!, { key: "ArrowRight" });
    expect(document.activeElement).toHaveAccessibleName("Stop 3 of 5: Understand");
    fireEvent.click(document.activeElement!);
    expect(onSelect).toHaveBeenCalledWith(2);
  });

  it("arrows wrap round, and Home and End go to the ends (A-03)", () => {
    const { group } = setup();
    const first = stop(group, "Stop 1 of 5: Observe");
    first.focus();
    fireEvent.keyDown(first, { key: "ArrowLeft" });
    expect(document.activeElement).toHaveAccessibleName("Stop 5 of 5: Decide");
    fireEvent.keyDown(document.activeElement!, { key: "ArrowRight" });
    expect(document.activeElement).toHaveAccessibleName("Stop 1 of 5: Observe");
    fireEvent.keyDown(document.activeElement!, { key: "End" });
    expect(document.activeElement).toHaveAccessibleName("Stop 5 of 5: Decide");
    fireEvent.keyDown(document.activeElement!, { key: "Home" });
    expect(document.activeElement).toHaveAccessibleName("Stop 1 of 5: Observe");
  });
});

describe("PartTags", () => {
  const shown = (props: { active: number; open: boolean; home: boolean }) => {
    const { container, unmount } = render(<PartTags {...props} register={() => {}} />);
    const names = [...container.querySelectorAll('[data-shown="true"]')].map((e) => e.textContent);
    expect(container.firstElementChild).toHaveAttribute("aria-hidden", "true");
    unmount();
    return names;
  };

  it("shows no name on the whole instrument, the current part at a stop, and all five when open", () => {
    expect(shown({ active: 0, open: false, home: true })).toEqual([]);
    expect(shown({ active: 3, open: false, home: false })).toEqual(["4 Estimate"]);
    expect(shown({ active: 0, open: true, home: true })).toEqual(STOPS.map((s, i) => `${i + 1} ${s.part}`));
  });
});

describe("HeroControls", () => {
  it("opens, pauses and resets, with labels that name the action", () => {
    const on = { onToggleOpen: vi.fn(), onTogglePause: vi.fn(), onReset: vi.fn() };
    const { rerender } = render(<HeroControls open={false} paused={false} {...on} />);
    // the label names the action, so the button carries no pressed state: a paused hero must not read
    // "Play, toggle button, pressed" (WAI-ARIA APG: a toggle's label does not change with its state)
    expect(screen.getByRole("button", { name: "Pause" })).not.toHaveAttribute("aria-pressed");
    fireEvent.click(screen.getByRole("button", { name: "Pause" }));
    expect(on.onTogglePause).toHaveBeenCalledTimes(1);
    fireEvent.click(screen.getByRole("button", { name: "Open the instrument" }));
    expect(on.onToggleOpen).toHaveBeenCalledTimes(1);
    rerender(<HeroControls open paused {...on} />);
    expect(screen.getByRole("button", { name: "Play" })).not.toHaveAttribute("aria-pressed");
    expect(screen.getByRole("button", { name: "Close the instrument" })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Reset" }));
    expect(on.onReset).toHaveBeenCalledTimes(1);
  });
});

describe("StopNote", () => {
  it("shows provenance at Estimate and no slider", () => {
    render(<StopNote active={3} />);
    expect(screen.getByText("REAL")).toBeInTheDocument();
    expect(screen.getByText("SYNTHETIC")).toBeInTheDocument();
    expect(screen.queryByRole("slider")).toBeNull();
  });

  it("is one sentence that does not repeat the chapter's heading, and describes the open view (E-08)", () => {
    const { container, rerender } = render(<StopNote active={4} />);
    expect(screen.getByText(STOPS[4]!.body)).toBeInTheDocument();
    expect(screen.queryByText(STOPS[4]!.heading)).toBeNull();
    expect(screen.queryByRole("slider")).toBeNull();
    expect(container.firstElementChild).toHaveClass("min-h-[4.25rem]");
    rerender(<StopNote active={4} open />);
    expect(screen.getByText(OPEN_NOTE)).toBeInTheDocument();
  });

  it("is not a live region: passive scrolling must not talk over the chapter being read", () => {
    const { container } = render(<StopNote active={2} />);
    expect(container.querySelector("[aria-live]")).toBeNull();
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

describe("DecideCut with the planner's curve", () => {
  // share k reaches k^0.5 * 10 percent: any curve will do, the component must only read it
  const reached = Array.from({ length: 100 }, (_, i) => Math.sqrt((i + 1) / 100));
  const setup = () =>
    render(
      <ObservatoryProvider initialWide={false}>
        <DecideCut reached={reached} />
        <CutProbe />
      </ObservatoryProvider>,
    );
  const slider = () => screen.getByRole("slider", { name: /Contact the top \d+% of test offers/ });

  it("shows the curve's own value for the chosen share, at every size and without the 3D view", () => {
    const { container } = setup();
    expect(slider()).toHaveValue("10");
    for (const share of [10, 20, 50, 100]) {
      fireEvent.change(slider(), { target: { value: String(share) } });
      const expected = fmtPct(reached[share - 1]);
      expect(container.querySelector("[data-reached]")).toHaveTextContent(expected);
      expect(slider()).toHaveAttribute("aria-valuetext", `Top ${share}% of test offers: ${expected} of purchases reached`);
    }
  });

  it("offers only shares whose result was measured: the tenths", () => {
    setup();
    expect(slider()).toHaveAttribute("min", "10");
    expect(slider()).toHaveAttribute("max", "100");
    expect(slider()).toHaveAttribute("step", "10");
    for (const d of targetA.deciles) expect(planner.curve[d.decile * 10 - 1]!.share_of_purchases).toBeCloseTo(d.cum_capture, 4);
  });

  it("moves the illustrative plane with it", () => {
    setup();
    const before = Number(screen.getByTestId("cut").textContent);
    fireEvent.change(slider(), { target: { value: "60" } });
    expect(Number(screen.getByTestId("cut").textContent)).toBeGreaterThan(before);
  });

  it("has step buttons, so no drag is ever needed (WCAG 2.5.7), that stop at the ends without losing focus", () => {
    const { container } = setup();
    const spoken = container.querySelector<HTMLElement>("[data-decide-cut] [role=status]");
    const [fewer, more] = ["Ten percent fewer", "Ten percent more"].map((name) => screen.getByRole("button", { name }));
    fireEvent.click(more!);
    expect(slider()).toHaveValue("20");
    expect(spoken).toHaveTextContent("Top 20% of test offers"); // a press is spoken
    fewer!.focus();
    fireEvent.click(fewer!);
    expect(slider()).toHaveValue("10");
    expect(fewer).toHaveAttribute("aria-disabled", "true");
    expect(fewer).toHaveFocus();
    fireEvent.click(fewer!); // nothing below the first tenth
    expect(slider()).toHaveValue("10");
    fireEvent.change(slider(), { target: { value: "100" } });
    expect(spoken).toBeEmptyDOMElement(); // the slider speaks for itself
    fireEvent.click(more!);
    expect(slider()).toHaveValue("100");
  });

  it("is labelled REAL and says it is not a coupon effect", () => {
    setup();
    expect(screen.getByText("REAL")).toBeInTheDocument();
    expect(screen.getByText(/not the effect of a coupon/)).toBeInTheDocument();
  });
});

describe("DecideCut where the data is withheld", () => {
  const setup = (live: boolean, wide: boolean) =>
    render(
      <ObservatoryProvider initialLive={live} initialWide={wide}>
        <DecideCut reached={null} />
        <CutProbe />
      </ObservatoryProvider>,
    );

  it("renders nothing when there is no scene for it to move", () => {
    setup(false, true);
    expect(screen.queryByRole("slider")).toBeNull();
    cleanup();
    setup(true, false);
    expect(screen.queryByRole("slider")).toBeNull();
  });

  it("is called illustrative, shows no figure and moves only the plane (M-9)", () => {
    const { container } = setup(true, true);
    const slider = screen.getByRole("slider", { name: "Illustrative cut-off" });
    fireEvent.change(slider, { target: { value: "80" } });
    expect(slider).toHaveAttribute("aria-valuetext", "Deep into each ranking");
    expect(screen.getByTestId("cut")).toHaveTextContent("0.8");
    expect(screen.getByText(/stands for no result/)).toBeInTheDocument();
    expect(container.textContent).not.toMatch(/%|REAL/);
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
