import { beforeEach, describe, expect, it, vi } from "vitest";
const { from, upserts, createUser, updateUserById, profiles } = vi.hoisted(
  () => ({
    from: vi.fn(),
    upserts: new Map<
      string,
      { rows: Record<string, unknown>[]; options: unknown }[]
    >(),
    createUser: vi.fn(),
    updateUserById: vi.fn(),
    profiles: new Set<string>(),
  }),
);
vi.mock("@supabase/supabase-js", () => ({
  createClient: () => ({
    from,
    auth: { admin: { createUser, updateUserById } },
  }),
}));
import { createAdminClient } from "@/lib/supabase/admin";
import {
  createGuestIdentity,
  seedGuestWorkspace,
  guestSeedId,
} from "./provision";
const owner = "10000000-0000-4000-8000-000000000001";
describe("isolated guest provisioning", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    upserts.clear();
    profiles.clear();
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "http://localhost:54321");
    vi.stubEnv("SUPABASE_SERVICE_ROLE_KEY", "test-server-key");
    createUser.mockImplementation(async (input) => {
      profiles.add(input.id);
      return {
        data: {
          user: {
            id: input.id,
            email: input.email,
            app_metadata: input.app_metadata,
          },
        },
        error: null,
      };
    });
    updateUserById.mockResolvedValue({ error: null });
    from.mockImplementation((table) => ({
      select: () => ({
        eq: (_column: string, id: string) => ({
          maybeSingle: async () => ({
            data: profiles.has(id) ? { id } : null,
            error: null,
          }),
        }),
      }),
      upsert: async (rows: Record<string, unknown>[], options: unknown) => {
        upserts.set(table, [...(upserts.get(table) ?? []), { rows, options }]);
        return { error: null };
      },
    }));
  });
  it("creates an email-confirmed guest without sending mail or using regular account data", async () => {
    const user = await createGuestIdentity(createAdminClient());
    expect(user.id).toBeTruthy();
    expect(createUser).toHaveBeenCalledWith(
      expect.objectContaining({
        email: expect.stringMatching(/@preview\.evenly\.invalid$/),
        email_confirm: true,
        app_metadata: { temporary_preview: true, preview_seeded: false },
      }),
    );
  });
  it("seeds distinct group/task IDs for each guest and keeps owners inside their groups", async () => {
    const client = createAdminClient();
    await seedGuestWorkspace(client, owner, "2026-12-01");
    const groupRows = upserts.get("groups")![0].rows;
    const taskRows = upserts.get("tasks")![0].rows;
    const memberRows = upserts.get("group_members")![0].rows;
    expect(groupRows).toHaveLength(3);
    expect(taskRows.length).toBeGreaterThan(5);
    for (const task of taskRows) {
      expect(groupRows.some((g) => g.id === task.group_id)).toBe(true);
      if (task.owner_id)
        expect(
          memberRows.some(
            (m) => m.group_id === task.group_id && m.user_id === task.owner_id,
          ),
        ).toBe(true);
    }
    expect(guestSeedId(owner, "group:campus-commons")).not.toBe(
      guestSeedId(
        "20000000-0000-4000-8000-000000000001",
        "group:campus-commons",
      ),
    );
    expect(updateUserById).toHaveBeenCalledWith(owner, {
      app_metadata: { temporary_preview: true, preview_seeded: true },
    });
  });
  it("can resume setup without creating more teammates or overwriting saved work", async () => {
    const client = createAdminClient();
    await seedGuestWorkspace(client, owner, "2026-12-01");
    await seedGuestWorkspace(client, owner, "2026-12-01");
    expect(createUser).toHaveBeenCalledTimes(3);
    for (const calls of upserts.values())
      for (const call of calls)
        expect(call.options).toMatchObject({ ignoreDuplicates: true });
  });
  it("does not mark setup complete when a database write fails", async () => {
    from.mockImplementation(() => ({
      select: () => ({
        eq: () => ({
          maybeSingle: async () => ({ data: { id: owner }, error: null }),
        }),
      }),
      upsert: async () => ({ error: { message: "write failed" } }),
    }));
    await expect(
      seedGuestWorkspace(createAdminClient(), owner, "2026-12-01"),
    ).rejects.toThrow("could not be prepared");
    expect(updateUserById).not.toHaveBeenCalled();
  });
});
