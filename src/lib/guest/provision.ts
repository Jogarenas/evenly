import "server-only";
import { createHash, randomUUID } from "node:crypto";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/types/database";
import {
  users,
  groups,
  tasks,
  meetings,
  checkIns,
  getCourse,
} from "@/mocks/data";
import { AppError } from "@/lib/http/errors";

type Client = SupabaseClient<Database>;
export function guestSeedId(ownerId: string, label: string) {
  const hex = createHash("sha256")
    .update(`${ownerId}:${label}`)
    .digest("hex")
    .slice(0, 32)
    .split("");
  hex[12] = "4";
  hex[16] = "8";
  const value = hex.join("");
  return `${value.slice(0, 8)}-${value.slice(8, 12)}-${value.slice(12, 16)}-${value.slice(16, 20)}-${value.slice(20)}`;
}
function checked(result: { error: { message: string } | null }, stage: string) {
  if (result.error) {
    console.error("Guest workspace setup failed", { stage });
    throw new AppError(
      "GUEST_SETUP_FAILED",
      "Your guest workspace could not be prepared. Please try again.",
      503,
    );
  }
}
export async function createGuestIdentity(admin: Client) {
  const id = randomUUID();
  const email = `guest-${id}@preview.evenly.invalid`;
  const result = await admin.auth.admin.createUser({
    id,
    email,
    email_confirm: true,
    user_metadata: { full_name: "Alex Morgan" },
    app_metadata: { temporary_preview: true, preview_seeded: false },
  });
  checked(result, "identity");
  if (!result.data.user)
    throw new AppError(
      "GUEST_SETUP_FAILED",
      "Guest access could not be started.",
      503,
    );
  return result.data.user;
}

// IDs and conflict handling let a failed first visit resume without duplicating or overwriting work.
export async function seedGuestWorkspace(
  admin: Client,
  ownerId: string,
  today: string,
) {
  const userId = (id: string) =>
    id === "alex" ? ownerId : guestSeedId(ownerId, `user:${id}`);
  const groupId = (id: string) => guestSeedId(ownerId, `group:${id}`);
  const shift = (date: string) =>
    new Date(
      new Date(`${date}T12:00:00Z`).getTime() +
        (new Date(`${today}T12:00:00Z`).getTime() -
          new Date("2026-11-24T12:00:00Z").getTime()),
    )
      .toISOString()
      .slice(0, 10);
  for (const user of users.filter((u) => u.id !== "alex")) {
    const id = userId(user.id);
    const profile = await admin
      .from("profiles")
      .select("id")
      .eq("id", id)
      .maybeSingle();
    checked(profile, "teammate lookup");
    if (!profile.data)
      checked(
        await admin.auth.admin.createUser({
          id,
          email: `teammate-${id}@preview.evenly.invalid`,
          email_confirm: true,
          user_metadata: { full_name: user.name },
          app_metadata: {
            temporary_preview_teammate: true,
            preview_owner: ownerId,
          },
        }),
        "teammate identity",
      );
  }
  checked(
    await admin.from("groups").upsert(
      groups.map((g) => ({
        id: groupId(g.id),
        name: g.name,
        description: g.description,
        course: `${getCourse(g).code} · ${getCourse(g).name}`,
        due_date: shift(g.deadline),
        color: g.color,
        icon: g.icon,
        created_by: ownerId,
      })),
      { onConflict: "id", ignoreDuplicates: true },
    ),
    "groups",
  );
  checked(
    await admin.from("group_members").upsert(
      groups.flatMap((g) =>
        g.memberIds.map((id) => ({
          group_id: groupId(g.id),
          user_id: userId(id),
          role: id === "alex" ? ("creator" as const) : ("member" as const),
        })),
      ),
      { onConflict: "group_id,user_id", ignoreDuplicates: true },
    ),
    "members",
  );
  checked(
    await admin.from("member_skills").upsert(
      groups.flatMap((g) =>
        g.memberIds.map((id) => {
          const user = users.find((u) => u.id === id)!;
          return {
            group_id: groupId(g.id),
            user_id: userId(id),
            skills: user.skills,
            availability_hours: user.availability,
          };
        }),
      ),
      { onConflict: "group_id,user_id", ignoreDuplicates: true },
    ),
    "availability",
  );
  checked(
    await admin.from("meeting_notes").upsert(
      meetings.map((m) => ({
        id: guestSeedId(ownerId, `meeting:${m.id}`),
        group_id: groupId(m.groupId),
        title: m.title,
        meeting_date: shift(m.date),
        notes: m.notes,
        created_by: ownerId,
      })),
      { onConflict: "id", ignoreDuplicates: true },
    ),
    "meeting notes",
  );
  checked(
    await admin.from("check_ins").upsert(
      checkIns.map((c) => ({
        id: guestSeedId(ownerId, `check-in:${c.id}`),
        group_id: groupId(c.groupId),
        user_id: userId(c.userId),
        week_start: shift(c.date),
        done: c.completed,
        next: c.next,
        blocked: c.blockers,
      })),
      { onConflict: "group_id,user_id,week_start", ignoreDuplicates: true },
    ),
    "check-ins",
  );
  checked(
    await admin.from("tasks").upsert(
      tasks.map((t) => ({
        id: guestSeedId(ownerId, `task:${t.id}`),
        group_id: groupId(t.groupId),
        title: t.title,
        description: t.description,
        status: (
          {
            "To Do": "todo",
            "In Progress": "in_progress",
            "In Review": "in_review",
            Done: "done",
          } as const
        )[t.status],
        priority: ({ High: "high", Medium: "medium", Low: "low" } as const)[
          t.priority
        ],
        owner_id: t.status === "To Do" ? null : userId(t.ownerId),
        due_date: shift(t.dueDate),
        effort_hours: t.effort,
        source: "manual" as const,
        created_by: ownerId,
      })),
      { onConflict: "id", ignoreDuplicates: true },
    ),
    "tasks",
  );
  checked(
    await admin.auth.admin.updateUserById(ownerId, {
      app_metadata: { temporary_preview: true, preview_seeded: true },
    }),
    "setup marker",
  );
}
