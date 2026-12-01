import { beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";
const { createServerClient, getClaims } = vi.hoisted(() => ({
  createServerClient: vi.fn(),
  getClaims: vi.fn(),
}));
vi.mock("@supabase/ssr", () => ({ createServerClient }));
import { updateSession } from "./proxy";

describe("temporary guest access", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    getClaims.mockResolvedValue({ data: { claims: null } });
    createServerClient.mockReturnValue({ auth: { getClaims } });
  });
  it("opens only the guest entry page without contacting Supabase", async () => {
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
  it("does not grant signed-out visitors access to workspace APIs", async () => {
    const response = await updateSession(
      new NextRequest("https://evenly.test/api/groups/example/meetings"),
    );
    expect(response.status).toBe(401);
    expect(await response.json()).toMatchObject({
      error: { code: "UNAUTHENTICATED" },
    });
  });
  it("allows an authenticated guest to use normal workspace pages and APIs", async () => {
    getClaims.mockResolvedValue({
      data: {
        claims: { sub: "guest-id", app_metadata: { temporary_preview: true } },
      },
    });
    for (const path of [
      "/dashboard",
      "/groups",
      "/api/groups/example/meetings",
    ]) {
      const response = await updateSession(
        new NextRequest(`https://evenly.test${path}`),
      );
      expect(response.status).toBe(200);
      expect(response.headers.get("location")).toBeNull();
    }
  });
  it("closes guest application access when the temporary feature is disabled", async () => {
    vi.stubEnv("GUEST_PREVIEW_ENABLED", "false");
    try {
      getClaims.mockResolvedValue({
        data: {
          claims: {
            sub: "guest-id",
            app_metadata: { temporary_preview: true },
          },
        },
      });
      const response = await updateSession(
        new NextRequest("https://evenly.test/dashboard"),
      );
      expect(response.status).toBe(307);
    } finally {
      vi.unstubAllEnvs();
    }
  });
});
