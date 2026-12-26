import { render } from "@testing-library/react";
import { renderToString } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { ThemeScript, useTheme, type ThemeSite } from "@/components/theme-preference";

function Probe({ site }: { site: ThemeSite }) {
  return <p data-mode={useTheme(site)[0]} />;
}
const keys = { personal: "personal-theme-mode", portfolio: "home-theme-mode" } as const;

beforeEach(() => localStorage.clear());

describe.each(["personal", "portfolio"] as const)("%s theme", (site) => {
  it.each([
    [null, false, "light"],
    [null, true, "dark"],
    ["light", true, "light"],
    ["color", false, "color"],
    ["not-a-theme", true, "dark"],
  ])("saved %s with a dark system %s shows %s, before and after React", (saved, dark, expected) => {
    vi.stubGlobal("matchMedia", vi.fn().mockReturnValue({ matches: dark }));
    if (saved) localStorage.setItem(keys[site], saved);

    const { container } = render(<Probe site={site} />);
    expect(container.querySelector("p")).toHaveAttribute("data-mode", expected);

    const page = document.createElement("div");
    page.innerHTML = renderToString(<ThemeScript site={site} />);
    const script = page.querySelector("script")!;
    Object.defineProperty(document, "currentScript", { configurable: true, value: script });
    new Function(script.textContent!)();
    Reflect.deleteProperty(document, "currentScript");
    expect(page).toHaveAttribute("data-mode", expected);
    expect(page.style.colorScheme).toBe(expected === "dark" ? "dark" : "light");
  });
});
