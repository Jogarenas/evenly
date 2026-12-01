import { z } from "zod";
import { uuidSchema } from "@/lib/projects/schemas";
import { assertSameOrigin, errorResponse, readJson } from "@/lib/http/errors";
import { taskComments } from "@/lib/projects/mutations";
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string; taskId: string }> },
) {
  try {
    const { id, taskId } = await params;
    uuidSchema.parse(taskId);
    return Response.json({ comments: await taskComments(id, taskId) });
  } catch (error) {
    return errorResponse(error);
  }
}
export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string; taskId: string }> },
) {
  try {
    assertSameOrigin(request);
    const { id, taskId } = await params;
    uuidSchema.parse(taskId);
    const input = z
      .object({ text: z.string() })
      .strict()
      .parse(await readJson(request));
    return Response.json({
      comments: await taskComments(id, taskId, input.text ?? ""),
    });
  } catch (error) {
    return errorResponse(error);
  }
}
