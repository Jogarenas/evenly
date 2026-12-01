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

describe("temporary dashboard shortcut", () => {
  it("renders the shared dashboard with sample data and a temporary-access notice", () => {
    const html = renderToStaticMarkup(createElement(PreviewPage));
    expect(html).toContain("A little more together, Alex.");
    expect(html).toContain("Campus Commons");
    expect(html).toContain("My tasks");
    expect(html).toContain("Sample data only");
    expect(html).toContain("This shortcut will be removed later.");
    expect(html).toMatch(/<a(?=[^>]*href="\/preview")(?=[^>]*aria-current="page")[^>]*>/);
  });
  it("makes the bottom-right login footer branding link to the preview", async () => {
    const html = renderToStaticMarkup(
      await LoginPage({ searchParams: Promise.resolve({}) }),
    );
    expect(html).toMatch(
      /<footer>[\s\S]*<a[^>]*href="\/preview"[^>]*>Evenly<\/a>[\s\S]*<\/footer>/,
    );
  });
});
