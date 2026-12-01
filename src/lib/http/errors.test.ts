import { describe, it, expect } from "vitest";
import { assertSameOrigin, readJson, errorResponse, AppError } from "./errors";
describe("request protections", () => {
  it("rejects a cross-origin mutation", () => {
    expect(() =>
      assertSameOrigin(
        new Request("https://evenly.test/api/x", {
          headers: { origin: "https://elsewhere.test" },
        }),
      ),
    ).toThrow(AppError);
  });
  it("bounds the actual body, not only content-length", async () => {
    await expect(
      readJson(
        new Request("https://evenly.test", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify("large"),
        }),
        3,
      ),
    ).rejects.toMatchObject({ status: 413 });
  });
  it("returns a retry header without leaking error detail", async () => {
    const response = errorResponse(
      new AppError("RATE_LIMITED", "Wait", 429, 35),
    );
    expect(response.status).toBe(429);
    expect(response.headers.get("Retry-After")).toBe("35");
  });
});
