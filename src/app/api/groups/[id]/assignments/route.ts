import { revalidatePath } from "next/cache";
import { assertSameOrigin, errorResponse, readJson } from "@/lib/http/errors";
import { requireGroupContext } from "@/lib/projects/server";
import { confirmAssignment } from "@/lib/assignment/server";
import { assignmentConfirmationSchema } from "@/lib/assignment/schemas";
export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    assertSameOrigin(request);
    const { id } = await params;
    await requireGroupContext(id);
    const input = assignmentConfirmationSchema.parse(
      await readJson(request, 250_000),
    );
    const result = await confirmAssignment(id, input);
    revalidatePath(`/groups/${id}`, "layout");
    revalidatePath("/dashboard");
    return Response.json(result, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    return errorResponse(error);
  }
}
