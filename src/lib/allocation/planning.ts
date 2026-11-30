import { AppError } from "@/lib/http/errors";
import type {
  AllocationMember,
  AllocationSnapshot,
  AllocationTask,
  Recommendation,
} from "./contracts";

export function isEligible(task: AllocationTask) {
  return task.ownerId === null && task.status !== "Done";
}
export function inPlanningWindow(
  task: AllocationTask,
  snapshot: AllocationSnapshot,
) {
  return (
    task.status !== "Done" &&
    task.dueDate !== null &&
    task.dueDate <= snapshot.weekEnd
  );
}
export function memberWorkload(
  memberId: string,
  snapshot: AllocationSnapshot,
  excludeTaskId?: string,
) {
  const open = snapshot.tasks.filter(
    (task) =>
      task.ownerId === memberId &&
      task.id !== excludeTaskId &&
      task.status !== "Done",
  );
  const scheduled = open.filter((task) => inPlanningWindow(task, snapshot));
  return {
    hours: scheduled.reduce((total, task) => total + (task.effort ?? 0), 0),
    unknownEstimates: scheduled.filter((task) => task.effort === null).length,
    unscheduled: open.filter((task) => task.dueDate === null).length,
    outsideWindow: open.filter(
      (task) => task.dueDate !== null && task.dueDate > snapshot.weekEnd,
    ).length,
  };
}
export function assignmentProjection(
  task: AllocationTask,
  member: AllocationMember,
  snapshot: AllocationSnapshot,
) {
  const workload = memberWorkload(member.id, snapshot, task.id);
  const increment = inPlanningWindow(task, snapshot) ? task.effort : 0;
  const projectedHours = workload.hours + (increment ?? 0);
  const warnings: string[] = [];
  if (member.availabilityHours === null)
    warnings.push("This teammate hasn’t shared their weekly availability.");
  else if (member.availabilityHours === 0)
    warnings.push("This teammate has no availability this week.");
  else if (projectedHours > member.availabilityHours)
    warnings.push(
      "The known scheduled effort would exceed this teammate’s weekly availability.",
    );
  if (task.effort === null)
    warnings.push(
      "This task has no effort estimate. Its full impact is unknown.",
    );
  if (workload.unknownEstimates > 0)
    warnings.push(
      `${workload.unknownEstimates} other scheduled task(s) have no effort estimate.`,
    );
  if (workload.unscheduled > 0)
    warnings.push(
      `${workload.unscheduled} other task(s) have no due date and are outside the weekly total.`,
    );
  return { ...workload, increment, projectedHours, warnings };
}
export function validateRecommendations(
  items: Recommendation[],
  snapshot: AllocationSnapshot,
) {
  const seen = new Set<string>();
  for (const item of items) {
    const task = snapshot.tasks.find((task) => task.id === item.taskId);
    const member = snapshot.members.find(
      (member) => member.id === item.memberId,
    );
    if (!task || !isEligible(task) || !member || seen.has(item.taskId))
      throw new AppError(
        "INVALID_AI_OUTPUT",
        "The suggestions didn’t match the current group. Please try again.",
        502,
      );
    if (
      (item.reason === "skill_fit" &&
        (item.skill === null || !member.skills.includes(item.skill))) ||
      (item.reason !== "skill_fit" && item.skill !== null)
    )
      throw new AppError(
        "INVALID_AI_OUTPUT",
        "A suggestion included an unsupported skill. Please try again.",
        502,
      );
    if (
      item.reason === "capacity" &&
      (member.availabilityHours === null ||
        member.availabilityHours === 0 ||
        task.effort === null)
    )
      throw new AppError(
        "INVALID_AI_OUTPUT",
        "A suggestion claimed capacity without enough information. Please try again.",
        502,
      );
    seen.add(item.taskId);
  }
  return items;
}
export function recommendationExplanation(
  item: Recommendation,
  member: AllocationMember,
) {
  if (item.reason === "skill_fit")
    return `${item.skill} is one of this teammate’s listed strengths. Review whether it fits this task.`;
  if (item.reason === "capacity")
    return `Suggested from the known task estimate and ${member.availabilityHours} hours of declared weekly availability. Review the projected workload below.`;
  return "Suggested to share the group’s open work. Review the workload and confirm this is a good fit.";
}
