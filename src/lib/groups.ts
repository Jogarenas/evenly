import { notFound, redirect } from "next/navigation";
import { AppError } from "@/lib/http/errors";
import { requireGroupContext } from "@/lib/projects/server";
export async function getGroupOr404(id: string) {
  try {
    return (await requireGroupContext(id)).group;
  } catch (error) {
    if (error instanceof AppError && error.status === 401) redirect("/login");
    if (error instanceof AppError && error.status === 404) notFound();
    throw error;
  }
}
