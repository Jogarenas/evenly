import {
  currentUser,
  groups,
  getCourse,
  getUser,
  getGroupTasks,
  getProgress,
  milestones,
} from "./data";
import type { GroupContext } from "@/lib/projects/types";

export const previewUser = currentUser;
export const previewGroups: (GroupContext & { progress: number })[] =
  groups.map((group) => ({
    userId: currentUser.id,
    group: {
      id: group.id,
      name: group.name,
      description: group.description,
      course: `${getCourse(group).code} · ${getCourse(group).name}`,
      deadline: group.deadline,
      color:
        group.color === "sage"
          ? "sage"
          : group.color === "lavender"
            ? "lavender"
            : "blue",
      icon: group.icon,
    },
    members: group.memberIds.map((id) => ({
      ...getUser(id),
      availabilityHours: getUser(id).availability,
      skillsUpdatedAt: null,
    })),
    tasks: getGroupTasks(group.id).map((task) => ({
      ...task,
      updatedAt: "2026-11-24T12:00:00Z",
    })),
    progress: getProgress(group.id),
  }));
export const previewMilestones = milestones
  .filter((m) => !m.complete)
  .sort((a, b) => a.date.localeCompare(b.date));
