import { uuidSchema } from "@/lib/projects/schemas";
import { assertSameOrigin, errorResponse, readJson } from "@/lib/http/errors";
import { saveTask } from "@/lib/projects/mutations";
export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string; taskId: string }> },
) {
  try {
    assertSameOrigin(request);
    const { id, taskId } = await params;
    uuidSchema.parse(taskId);
    return Response.json({
      task: await saveTask(id, await readJson(request), taskId),
    });
  } catch (error) {
    return errorResponse(error);
  }
}
