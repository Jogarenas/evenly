import type { Database } from "@/types/database";
import type { ProjectGroup, ProjectMember, ProjectTask } from "./types";
type Tables = Database["public"]["Tables"];
export function mapGroup(row: Tables["groups"]["Row"]): ProjectGroup {
  return {
    id: row.id,
    name: row.name,
    description: row.description ?? "",
    course: row.course ?? "",
    deadline: row.due_date,
    color:
      row.color === "sage" || row.color === "lavender" ? row.color : "blue",
    icon: row.icon === "leaf" || row.icon === "chart" ? row.icon : "code",
  };
}
export function mapMember(
  profile: Tables["profiles"]["Row"],
  skill?: Tables["member_skills"]["Row"],
): ProjectMember {
  const name = profile.display_name || "Teammate";
  return {
    id: profile.id,
    name,
    email: "",
    initials: name
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((s) => s[0])
      .join("")
      .toUpperCase(),
    color: ["blue", "peach", "sage", "lavender"][
      parseInt(profile.id.replaceAll("-", "").slice(-4), 16) % 4
    ],
    skills: skill?.skills ?? [],
    availability: skill?.availability_hours ?? 0,
    availabilityHours: skill?.availability_hours ?? null,
    skillsUpdatedAt: skill?.updated_at ?? null,
  };
}
export function mapTask(row: Tables["tasks"]["Row"]): ProjectTask {
  return {
    id: row.id,
    groupId: row.group_id,
    title: row.title,
    description: row.description ?? "",
    ownerId: row.owner_id,
    dueDate: row.due_date,
    status: {
      todo: "To Do",
      in_progress: "In Progress",
      in_review: "In Review",
      done: "Done",
    }[row.status] as ProjectTask["status"],
    priority: { high: "High", medium: "Medium", low: "Low" }[
      row.priority
    ] as ProjectTask["priority"],
    effort: row.effort_hours,
    comments: 0,
    updatedAt: row.updated_at,
  };
}
