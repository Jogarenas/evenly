import {
  APICallError,
  NoObjectGeneratedError,
  NoOutputGeneratedError,
  RetryError,
} from "ai";
import { AppError } from "@/lib/http/errors";
import { GatewayError } from "@ai-sdk/gateway";
export function normalizeModelError(error: unknown): never {
  if (error instanceof Error && error.name === "GatewayAuthenticationError")
    throw new AppError(
      "AI_NOT_CONFIGURED",
      "The AI Gateway key was not accepted. Ask the workspace owner to check AI_GATEWAY_API_KEY.",
      503,
    );
  if (RetryError.isInstance(error) && error.lastError !== error)
    normalizeModelError(error.lastError);
  if (
    NoObjectGeneratedError.isInstance(error) ||
    NoOutputGeneratedError.isInstance(error)
  )
    throw new AppError(
      "INVALID_AI_OUTPUT",
      "The AI returned an incomplete result. Your source is preserved; please try again.",
      502,
    );
  if (APICallError.isInstance(error) || GatewayError.isInstance(error)) {
    if (error.statusCode === 429) {
      const raw = APICallError.isInstance(error)
        ? Number(error.responseHeaders?.["retry-after"])
        : NaN;
      throw new AppError(
        "RATE_LIMITED",
        "The AI provider is busy. Please try again shortly.",
        429,
        Number.isFinite(raw) && raw > 0 ? Math.min(3600, Math.ceil(raw)) : 60,
      );
    }
    if (error.statusCode === 403 && GatewayError.isInstance(error))
      throw new AppError(
        "AI_ACCESS_BLOCKED",
        "AI Gateway access is blocked. Ask the workspace owner to check account verification and billing setup.",
        503,
      );
    if (error.statusCode === 401 || error.statusCode === 403)
      throw new AppError(
        "AI_NOT_CONFIGURED",
        "The AI credentials were not accepted. Ask the workspace owner to check setup.",
        503,
      );
    if (error.statusCode === 402)
      throw new AppError(
        "AI_BUDGET_EXHAUSTED",
        "AI credits or the configured spending budget are exhausted.",
        503,
      );
  }
  throw error;
}
