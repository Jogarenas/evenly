import { listProjectGroups } from "@/lib/projects/server";
import { getCurrentUser } from "@/lib/auth";
import { getAssignmentMilestones } from "@/lib/assignment/server";
import { DashboardView } from "./dashboard-view";

export async function Dashboard() {
  const [contexts, user] = await Promise.all([
    listProjectGroups(),
    getCurrentUser(),
  ]);
  const milestones = (
    await Promise.all(contexts.map((c) => getAssignmentMilestones(c.group.id)))
  )
    .flat()
    .filter((m) => !m.complete)
    .sort((a, b) => a.date.localeCompare(b.date));
  return (
    <DashboardView contexts={contexts} user={user} milestones={milestones} />
  );
}
