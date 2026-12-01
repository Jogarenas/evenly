import { describe, expect, it } from "vitest";
import { toCsv } from "./exports";
describe("CSV exports", () => {
  it("quotes embedded delimiters/newlines and neutralizes spreadsheet formulas", () => {
    expect(
      toCsv([
        ["Member", "Task"],
        ["A, B", 'Review "draft"\nnotes'],
        ["Alex", "=HYPERLINK(1)"],
      ]),
    ).toBe(
      '\uFEFF"Member","Task"\r\n"A, B","Review ""draft""\nnotes"\r\n"Alex","\'=HYPERLINK(1)"',
    );
  });
});
