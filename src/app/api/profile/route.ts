import { assertSameOrigin, errorResponse, readJson } from "@/lib/http/errors";
import { saveProfile } from "@/lib/projects/mutations";
export async function PATCH(request: Request) {
  try {
    assertSameOrigin(request);
    return Response.json(await saveProfile(await readJson(request)));
  } catch (error) {
    return errorResponse(error);
  }
}
