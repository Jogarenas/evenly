export type TaskStatus = "To Do" | "In Progress" | "In Review" | "Done";
export interface User {
  isGuest?: boolean;
  id: string;
  name: string;
  initials: string;
  email: string;
  color: string;
  skills: string[];
  availability: number;
}
export interface Course {
  id: string;
  code: string;
  name: string;
}
export interface Group {
  id: string;
  name: string;
  description: string;
  courseId: string;
  memberIds: string[];
  deadline: string;
  color: string;
  icon: "leaf" | "code" | "chart";
}
export interface Task {
  id: string;
  groupId: string;
  title: string;
  description: string;
  ownerId: string;
  dueDate: string;
  status: TaskStatus;
  priority: "High" | "Medium" | "Low";
  effort: number;
  comments: number;
}
export interface Milestone {
  id: string;
  groupId: string;
  title: string;
  description: string;
  date: string;
  complete: boolean;
}
export interface Meeting {
  id: string;
  groupId: string;
  title: string;
  date: string;
  notes: string;
}
export interface ActionItem {
  id: string;
  meetingId: string;
  title: string;
  ownerId?: string;
  dueDate: string;
  warning?: "Unclear owner" | "Possible duplicate";
}
export interface Contribution {
  id: string;
  groupId: string;
  userId: string;
  taskId: string;
  date: string;
  detail: string;
}
export interface CheckIn {
  id: string;
  groupId: string;
  userId: string;
  date: string;
  completed: string;
  next: string;
  blockers: string;
}
