/**
 * What every page must be: short, in plain words, with nothing to drag or set, one finding per box, and the
 * SYNTHETIC label on everything simulated. The owner presents these pages to business people.
 */
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("next/navigation", () => ({ usePathname: () => "/app/overview", redirect: vi.fn() }));
class RO {
  observe() {}
  unobserve() {}
  disconnect() {}
}
vi.stubGlobal("ResizeObserver", RO);
vi.stubGlobal("IntersectionObserver", RO);
vi.stubGlobal("matchMedia", (query: string) => ({ matches: false, media: query, addEventListener() {}, removeEventListener() {} }));
afterEach(cleanup);

const PAGES = {
  "/": () => import("./(marketing)/page"),
  "/app/overview": () => import("./(workspace)/app/overview/page"),
  "/app/data-exploration": () => import("./(workspace)/app/data-exploration/page"),
  "/app/target-a": () => import("./(workspace)/app/target-a/page"),
  "/app/campaign-planner": () => import("./(workspace)/app/campaign-planner/page"),
  "/app/target-b": () => import("./(workspace)/app/target-b/page"),
  "/methodology": () => import("./(workspace)/methodology/page"),
} as const;
type Path = keyof typeof PAGES;
const open = async (path: Path) => {
  const { default: Page } = await PAGES[path]();
  return render(<Page />).container;
};
const paths = Object.keys(PAGES) as Path[];

describe("every page", () => {
  it.each(paths)("%s is short and has no slider, form field or fold-out; the EDA has its one filter and a few choices", async (path) => {
    const page = await open(path);
    const eda = path === "/app/data-exploration";
    expect(page.querySelectorAll("input:not([type=radio]), textarea, details")).toHaveLength(0);
    expect(page.querySelectorAll("select")).toHaveLength(eda ? 1 : 0);
    expect(page.querySelectorAll("fieldset")).toHaveLength(eda ? 3 : 0);
    expect(page.textContent!.split(/\s+/).length).toBeLessThan(eda ? 900 : 450);
    expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
  });

  it.each(paths)("%s uses no jargon", async (path) => {
    const page = await open(path);
    // the technical name of a measure may stand once, in the small print of the goals
    page.querySelectorAll("[data-goal] dd:last-child").forEach((e) => e.remove());
    expect(page.textContent).not.toMatch(/PR-AUC|\bECE\b|decile|calibrat|log-odds|Target [AB]\b|test fold|propensity|uplift|private.label|exposure|baseline|cut-off/i);
  });

  it.each(paths.slice(1, 6))("%s: every box with a chart says what to do or what comes next, except the list of inputs", async (path) => {
    const page = await open(path);
    for (const box of page.querySelectorAll<HTMLElement>("section.panel:has([role=img], [data-towers])")) {
      if (box.id === "drivers" || box.id === "try") continue;
      expect(box.textContent, box.id).toMatch(/What to do:|Good to know:|Next step:|Why LightGBM:/);
    }
  });
});

describe("the membership page", () => {
  it("shows the SYNTHETIC notice before the first result, and marks every box", async () => {
    const page = await open("/app/target-b");
    const notice = screen.getByRole("note", { name: "Synthetic data notice" });
    const first = page.querySelector("section")!;
    expect(notice.compareDocumentPosition(first) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    for (const box of page.querySelectorAll("section")) expect(box.className).toContain("border-dashed");
    expect(within(page).queryByText("REAL")).toBeNull();
  });
});

describe("the EDA", () => {
  it("asks five questions, and the filter changes the titles and the numbers", async () => {
    const page = await open("/app/data-exploration");
    expect(within(page).getAllByRole("heading", { level: 2 }).map((h) => h.textContent)).toEqual(["What do people buy?", "When do they shop?", "Who brings the money?", "Which coupons get used?", "Who will buy again?"]);
    const title = (id: string) => page.querySelector(`#${id}-title`)!.textContent;
    expect(title("departments")).toBe("Groceries bring 51% of all sales");
    fireEvent.click(within(page).getByRole("button", { name: "Next department" }));
    fireEvent.change(within(page).getByRole("combobox"), { target: { value: "DELI" } });
    await waitFor(() => expect(title("departments")).toMatch(/^Deli: \d+% of all sales/));
    expect(title("together")).toBe("Deli meats and deli cheese go together");
    fireEvent.change(within(page).getByRole("combobox"), { target: { value: "KIOSK-GAS" } });
    await waitFor(() => expect(title("together")).toBe("Fuel: mostly bought alone"));
    expect(page.querySelector("#habit")!.textContent).toContain("Fuel has too few offers, so this is the whole shop.");
  });
});

describe("the honest notes", () => {
  it("the money is called an example, with its costs, and not Bazaro's", async () => {
    const page = await open("/app/campaign-planner");
    expect(page.querySelector("#money")!.textContent).toMatch(/^Example: .*Example costs, not Bazaro's: \$0\.05 to send, \$0\.50 coupon, \$4 profit/);
    expect(page.textContent).toMatch(/Some shoppers would have bought without a coupon/);
  });
  it("the model page says it mostly finds people who already buy", async () => {
    expect((await open("/app/target-a")).textContent).toMatch(/89 of 100 purchases come from households that bought it before/);
  });
});
