import { assertSameOrigin, errorResponse, readJson } from "@/lib/http/errors";
import { joinGroup } from "@/lib/projects/mutations";
export async function POST(request: Request) {
  try {
    assertSameOrigin(request);
    return Response.json(await joinGroup(await readJson(request)));
  } catch (error) {
    return errorResponse(error);
  }
}
