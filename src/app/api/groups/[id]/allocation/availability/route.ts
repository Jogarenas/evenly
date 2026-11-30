import { assertSameOrigin, errorResponse, readJson } from "@/lib/http/errors";
import { saveAvailability } from "@/lib/allocation/server";
export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    assertSameOrigin(request);
    const { id } = await params;
    return Response.json(
      await saveAvailability(id, await readJson(request, 4000)),
    );
  } catch (error) {
    return errorResponse(error);
  }
}
