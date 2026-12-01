import { assertSameOrigin, errorResponse, readJson } from "@/lib/http/errors";
import { saveTask } from "@/lib/projects/mutations";
export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    assertSameOrigin(request);
    const { id } = await params;
    return Response.json({ task: await saveTask(id, await readJson(request)) });
  } catch (error) {
    return errorResponse(error);
  }
}
