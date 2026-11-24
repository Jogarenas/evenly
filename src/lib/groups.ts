import { notFound } from "next/navigation";
import { groups } from "@/mocks/data";

export function getGroupOr404(id: string) {
  const group = groups.find((group) => group.id === id);
  if (!group) notFound();
  return group;
}
