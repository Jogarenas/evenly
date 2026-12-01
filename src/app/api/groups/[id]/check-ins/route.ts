import { assertSameOrigin, errorResponse, readJson } from "@/lib/http/errors";
import { saveCheckIn } from "@/lib/projects/mutations";
export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    assertSameOrigin(request);
    const { id } = await params;
    return Response.json({
      checkIn: await saveCheckIn(id, await readJson(request)),
    });
  } catch (error) {
    return errorResponse(error);
  }
}
