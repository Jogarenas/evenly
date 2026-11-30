import { assertSameOrigin, errorResponse } from "@/lib/http/errors";
import { requireGroupContext } from "@/lib/projects/server";
import { generateAssignmentDraft } from "@/lib/assignment/server";
import { readAssignmentMultipart } from "@/lib/assignment/pdf";
export const runtime = "nodejs";
export const maxDuration = 60;
export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    assertSameOrigin(request);
    const { id } = await params;
    await requireGroupContext(id);
    const form = await readAssignmentMultipart(request);
    const result = await generateAssignmentDraft(id, form);
    return Response.json(result, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    return errorResponse(error);
  }
}
