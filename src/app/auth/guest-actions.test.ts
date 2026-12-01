import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
const {
  client,
  admin,
  createClient,
  createAdminClient,
  createGuestIdentity,
  seedGuestWorkspace,
  redirect,
} = vi.hoisted(() => ({
  client: {
    auth: { getUser: vi.fn(), verifyOtp: vi.fn(), refreshSession: vi.fn() },
  },
  admin: { auth: { admin: { generateLink: vi.fn() } } },
  createClient: vi.fn(),
  createAdminClient: vi.fn(),
  createGuestIdentity: vi.fn(),
  seedGuestWorkspace: vi.fn(),
  redirect: vi.fn(),
}));
vi.mock("next/headers", () => ({
  headers: async () => new Headers({ "x-forwarded-for": "test-guest-action" }),
}));
vi.mock("next/navigation", () => ({ redirect }));
vi.mock("@/lib/supabase/server", () => ({ createClient }));
vi.mock("@/lib/supabase/admin", () => ({ createAdminClient }));
vi.mock("@/lib/guest/provision", () => ({
  createGuestIdentity,
  seedGuestWorkspace,
}));
import { startGuestWorkspace } from "./guest-actions";
const guest = {
  id: "10000000-0000-4000-8000-000000000001",
  email: "guest@preview.evenly.invalid",
  app_metadata: { temporary_preview: true, preview_seeded: false },
};
describe("guest entry", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.stubEnv("GUEST_PREVIEW_ENABLED", "true");
    createClient.mockResolvedValue(client);
    createAdminClient.mockReturnValue(admin);
    client.auth.getUser.mockResolvedValue({ data: { user: null } });
    createGuestIdentity.mockResolvedValue(guest);
    admin.auth.admin.generateLink.mockResolvedValue({
      data: { properties: { hashed_token: "test-hash" } },
      error: null,
    });
    client.auth.verifyOtp.mockResolvedValue({ error: null });
    client.auth.refreshSession.mockResolvedValue({ error: null });
    seedGuestWorkspace.mockResolvedValue(undefined);
    redirect.mockImplementation(() => {
      throw new Error("REDIRECT");
    });
  });
  afterEach(() => vi.unstubAllEnvs());
  it("keeps regular sessions and their data intact", async () => {
    client.auth.getUser.mockResolvedValue({
      data: { user: { id: "regular-user", app_metadata: {} } },
    });
    await expect(startGuestWorkspace()).rejects.toThrow("REDIRECT");
    expect(redirect).toHaveBeenCalledWith("/dashboard");
    expect(createAdminClient).not.toHaveBeenCalled();
    expect(createGuestIdentity).not.toHaveBeenCalled();
  });
  it("creates a private guest and exchanges the server-only token before seeding", async () => {
    await expect(startGuestWorkspace()).rejects.toThrow("REDIRECT");
    expect(client.auth.verifyOtp).toHaveBeenCalledWith({
      type: "magiclink",
      token_hash: "test-hash",
    });
    expect(seedGuestWorkspace).toHaveBeenCalledWith(
      admin,
      guest.id,
      expect.stringMatching(/^\d{4}-\d{2}-\d{2}$/),
    );
    expect(client.auth.refreshSession).toHaveBeenCalled();
  });
  it("reopens an existing guest without creating or reseeding anything", async () => {
    client.auth.getUser.mockResolvedValue({
      data: {
        user: {
          ...guest,
          app_metadata: { temporary_preview: true, preview_seeded: true },
        },
      },
    });
    await expect(startGuestWorkspace()).rejects.toThrow("REDIRECT");
    expect(createGuestIdentity).not.toHaveBeenCalled();
    expect(seedGuestWorkspace).not.toHaveBeenCalled();
  });
  it("never seeds a workspace after a failed sign-in exchange", async () => {
    client.auth.verifyOtp.mockResolvedValue({
      error: { message: "verification failed" },
    });
    expect(await startGuestWorkspace()).toMatchObject({
      error: expect.stringContaining("could not be started"),
    });
    expect(seedGuestWorkspace).not.toHaveBeenCalled();
    expect(redirect).not.toHaveBeenCalled();
  });
  it("can be switched off without creating a client or account", async () => {
    vi.stubEnv("GUEST_PREVIEW_ENABLED", "false");
    expect(await startGuestWorkspace()).toMatchObject({
      error: expect.stringContaining("currently closed"),
    });
    expect(createClient).not.toHaveBeenCalled();
  });
});
