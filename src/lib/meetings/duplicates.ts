import type { ProjectTask } from "@/lib/projects/types";
import type { DuplicateMatch } from "./schemas";
const stopWords = new Set(["a", "an", "the", "to", "for", "and", "of"]);
export function normalizeTitle(title: string) {
  return title
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim()
    .replace(/\s+/g, " ");
}
export function titleMatch(
  left: string,
  right: string,
): "exact" | "similar" | null {
  const a = normalizeTitle(left);
  const b = normalizeTitle(right);
  if (!a || !b) return null;
  if (a === b) return "exact";
  const wordsA = new Set(a.split(" ").filter((word) => !stopWords.has(word)));
  const wordsB = new Set(b.split(" ").filter((word) => !stopWords.has(word)));
  const common = [...wordsA].filter((word) => wordsB.has(word)).length;
  const union = new Set([...wordsA, ...wordsB]).size;
  return common >= 2 && union > 0 && common / union >= 0.65 ? "similar" : null;
}
export function findDuplicates(
  title: string,
  tasks: ProjectTask[],
): DuplicateMatch[] {
  return tasks.flatMap((task) => {
    const matchType = titleMatch(title, task.title);
    return matchType
      ? [{ taskId: task.id, title: task.title, status: task.status, matchType }]
      : [];
  });
}

export function duplicateReviewComplete(
  acknowledged: boolean,
  acknowledgedIds: string[],
  matches: DuplicateMatch[],
) {
  return (
    matches.length === 0 ||
    (acknowledged &&
      matches.every((match) => acknowledgedIds.includes(match.taskId)))
  );
}
