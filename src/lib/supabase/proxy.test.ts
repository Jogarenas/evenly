import { beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";
const { createServerClient, getClaims } = vi.hoisted(() => ({
  createServerClient: vi.fn(),
  getClaims: vi.fn(),
}));
vi.mock("@supabase/ssr", () => ({ createServerClient }));
import { updateSession } from "./proxy";

describe("temporary dashboard access", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    getClaims.mockResolvedValue({ data: { claims: null } });
    createServerClient.mockReturnValue({ auth: { getClaims } });
  });
  it("opens the sample preview without contacting Supabase or creating a session", async () => {
    const response = await updateSession(
      new NextRequest("https://evenly.test/preview"),
    );
    expect(response.status).toBe(200);
    expect(response.headers.get("location")).toBeNull();
    expect(response.cookies.getAll()).toEqual([]);
    expect(createServerClient).not.toHaveBeenCalled();
  });
  it.each([
    "/dashboard",
    "/dashboard?preview=1",
    "/groups",
    "/settings",
    "/preview/private",
  ])("keeps %s behind sign-in", async (path) => {
    const response = await updateSession(
      new NextRequest(`https://evenly.test${path}`),
    );
    expect(response.status).toBe(307);
    expect(response.headers.get("location")).toBe("https://evenly.test/login");
  });
  it("does not grant guest access to workspace APIs", async () => {
    const response = await updateSession(
      new NextRequest("https://evenly.test/api/groups/example/meetings"),
    );
    expect(response.status).toBe(401);
    expect(await response.json()).toMatchObject({
      error: { code: "UNAUTHENTICATED" },
    });
  });
});
