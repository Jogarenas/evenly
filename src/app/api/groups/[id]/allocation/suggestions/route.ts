import { assertSameOrigin, errorResponse, readJson } from "@/lib/http/errors";
import { generateInputSchema } from "@/lib/allocation/contracts";
import {
  generateAllocationSuggestions,
  getAllocationState,
} from "@/lib/allocation/server";
export const runtime = "nodejs";
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const { id } = await params;
    return Response.json(await getAllocationState(id), {
      headers: { "Cache-Control": "no-store" },
    });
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
    const input = generateInputSchema.parse(await readJson(request, 2000));
    return Response.json(
      await generateAllocationSuggestions(id, input.requestId),
    );
  } catch (error) {
    return errorResponse(error);
  }
}
