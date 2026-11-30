import { createHash, randomUUID } from "node:crypto";
import { AppError } from "@/lib/http/errors";
import { AI_SYSTEM_PROMPT } from "./contracts";
import type {
  AiStore,
  GenerationRequest,
  GenerationResult,
  ModelAdapter,
} from "./contracts";
function canonical(value: unknown): string {
  if (value === null || typeof value !== "object")
    return JSON.stringify(value) ?? "null";
  if (Array.isArray(value)) return `[${value.map(canonical).join(",")}]`;
  return `{${Object.entries(value)
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([k, v]) => `${JSON.stringify(k)}:${canonical(v)}`)
    .join(",")}}`;
}
export function generationKey<T>(request: GenerationRequest<T>, model: string) {
  return createHash("sha256")
    .update(
      canonical({
        operation: request.operation,
        userId: request.userId,
        groupId: request.groupId,
        input: JSON.parse(JSON.stringify(request.input) ?? "null"),
        system: request.system,
        wrapperSystem: AI_SYSTEM_PROMPT,
        model,
        prompt: request.promptVersion,
        schema: request.schemaVersion,
      }),
    )
    .digest("hex");
}
export function createGenerator(
  store: AiStore,
  adapter: ModelAdapter,
  model: string,
) {
  return async function generate<T>(
    request: GenerationRequest<T>,
  ): Promise<GenerationResult<T>> {
    const requestId = randomUUID();
    let encoded: string | undefined;
    try {
      encoded = JSON.stringify(request.input);
    } catch {
      throw new AppError("INVALID_INPUT", "The AI input must be valid JSON.");
    }
    if (!encoded) throw new AppError("INVALID_INPUT", "The AI input is empty.");
    if (encoded.length > 80_000)
      throw new AppError(
        "INPUT_TOO_LARGE",
        "Please shorten the source text.",
        413,
      );
    const requestQuota = await store.consume(
      request.userId,
      request.groupId,
      "request",
    );
    if (!requestQuota.allowed)
      throw new AppError(
        "RATE_LIMITED",
        "Too many requests. Please wait a moment.",
        429,
        requestQuota.retryAfter,
      );
    const key = generationKey(request, model);
    const cached = await store.read(key, request.groupId);
    if (cached !== null) {
      const parsed = request.schema.safeParse(cached);
      if (parsed.success) return { data: parsed.data, cached: true, requestId };
    }
    const quota = await store.consume(
      request.userId,
      request.groupId,
      "generation",
    );
    if (!quota.allowed)
      throw new AppError(
        "RATE_LIMITED",
        "Your AI generation limit has been reached. Please try again later.",
        429,
        quota.retryAfter,
      );
    const started = Date.now();
    try {
      const output = await adapter.generate(request, model);
      const parsed = request.schema.safeParse(output);
      if (!parsed.success)
        throw new AppError(
          "INVALID_AI_OUTPUT",
          "The AI returned an incomplete result. Please try again.",
          502,
        );
      await store.write(
        key,
        request.groupId,
        parsed.data,
        request.ttlSeconds ?? 3600,
      );
      console.info("AI generation", {
        operation: request.operation,
        requestId,
        model,
        durationMs: Date.now() - started,
      });
      return { data: parsed.data, cached: false, requestId };
    } catch (error) {
      if (error instanceof AppError) throw error;
      if (
        error instanceof Error &&
        (error.name === "TimeoutError" || error.name === "AbortError")
      )
        throw new AppError(
          "AI_TIMEOUT",
          "The AI took too long. Your source is still here; please try again.",
          504,
        );
      throw new AppError(
        "AI_UNAVAILABLE",
        "The AI is unavailable. Please try again shortly.",
        503,
      );
    }
  };
}
