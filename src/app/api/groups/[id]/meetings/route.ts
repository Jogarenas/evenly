import { assertSameOrigin, errorResponse, readJson } from "@/lib/http/errors";
import { requireGroupContext } from "@/lib/projects/server";
import { saveMeetingSchema } from "@/lib/meetings/schemas";
import { listMeetings, saveMeeting } from "@/lib/meetings/server";
export const runtime = "nodejs";
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const { id } = await params;
    await requireGroupContext(id);
    return Response.json(await listMeetings(id));
  } catch (error) {
    return errorResponse(error);
  }
}
export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    assertSameOrigin(request);
    const { id } = await params;
    await requireGroupContext(id);
    const input = saveMeetingSchema.parse(await readJson(request, 160_000));
    return Response.json({ meeting: await saveMeeting(id, input) });
  } catch (error) {
    return errorResponse(error);
  }
}
