import { assertSameOrigin, errorResponse } from "@/lib/http/errors";
import { createInvite } from "@/lib/projects/mutations";
export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    assertSameOrigin(request);
    const { id } = await params;
    return Response.json({ invite: await createInvite(id) });
  } catch (error) {
    return errorResponse(error);
  }
}
