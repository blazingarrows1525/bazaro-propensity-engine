import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { Wobbler } from "./wobbler";

describe("the shelf wobbler", () => {
  it("as a list, keeps its term and descriptions directly inside a description list (axe: dlitem, definition-list)", () => {
    const { container } = render(
      <div>
        <Wobbler list>
          <dt>lift in the top-scored tenth</dt>
          <dd>6.43×</dd>
          <dd>brief target 3× or more</dd>
        </Wobbler>
      </div>,
    );
    const items = container.querySelectorAll("dt, dd");
    expect(items).toHaveLength(3);
    items.forEach((el) => expect(el.parentElement?.tagName).toBe("DL"));
    container.querySelectorAll("dl").forEach((dl) => expect(dl.querySelector(":scope > :not(dt, dd, div)")).toBeNull());
  });

  it("otherwise is an ordinary sign", () => {
    const { container } = render(<Wobbler>Own brand</Wobbler>);
    expect(container.querySelector("dl")).toBeNull();
    expect(container.querySelector(".wobbler-sign")).toHaveTextContent("Own brand");
  });
});
