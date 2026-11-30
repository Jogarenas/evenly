import { assertSameOrigin, errorResponse, readJson } from "@/lib/http/errors";
import { requireGroupContext } from "@/lib/projects/server";
import { confirmActionsSchema } from "@/lib/meetings/schemas";
import { confirmActions } from "@/lib/meetings/server";
export const runtime = "nodejs";
export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    assertSameOrigin(request);
    const { id } = await params;
    await requireGroupContext(id);
    const input = confirmActionsSchema.parse(await readJson(request, 250_000));
    return Response.json(await confirmActions(id, input));
  } catch (error) {
    return errorResponse(error);
  }
}
