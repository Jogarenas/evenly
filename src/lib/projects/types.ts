import type { Task, User } from "@/types";
export interface ProjectGroup {
  id: string;
  name: string;
  description: string;
  course: string;
  deadline: string | null;
  color: "blue" | "sage" | "lavender";
  icon: "leaf" | "code" | "chart";
}
export interface ProjectMember extends User {
  availabilityHours: number | null;
  skillsUpdatedAt: string | null;
}
export interface ProjectTask extends Omit<
  Task,
  "ownerId" | "dueDate" | "effort"
> {
  ownerId: string | null;
  dueDate: string | null;
  effort: number | null;
  updatedAt: string;
}
export interface GroupContext {
  userId: string;
  group: ProjectGroup;
  members: ProjectMember[];
  tasks: ProjectTask[];
}
