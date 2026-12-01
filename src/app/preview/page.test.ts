import { describe, expect, it, vi } from "vitest";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
vi.mock("next/navigation", () => ({ usePathname: () => "/preview" }));
vi.mock("@/lib/supabase/server", () => ({
  createClient: () => {
    throw new Error("Guest preview must not access saved workspace data");
  },
}));
import PreviewPage from "./page";
import LoginPage from "../(auth)/login/page";

describe("temporary guest workspace entry", () => {
  it("offers a saved guest workspace with live AI without fetching protected data during rendering", () => {
    const html = renderToStaticMarkup(createElement(PreviewPage));
    expect(html).toContain("Open guest workspace");
    expect(html).toContain("live AI");
    expect(html).toContain("guest account");
    expect(html).not.toContain("Sample data only");
  });
  it("offers one-click guest entry in the login footer", async () => {
    const html = renderToStaticMarkup(
      await LoginPage({ searchParams: Promise.resolve({}) }),
    );
    expect(html).toMatch(
      /<footer>[\s\S]*<button[^>]*aria-label="Evenly — enter temporary guest workspace"[^>]*>Evenly<\/button>[\s\S]*<\/footer>/,
    );
  });
});
