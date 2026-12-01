import "server-only";
import { generateText, Output } from "ai";
import { createClient as createSupabaseClient } from "@supabase/supabase-js";
import { z } from "zod";
import { AppError } from "@/lib/http/errors";
import { requireGroupContext } from "@/lib/projects/server";
import { callRpc } from "@/lib/supabase/rpc";
import type { Database } from "@/types/database";
import type { AiStore, GenerationRequest, ModelAdapter } from "./contracts";
import { createGenerator } from "./engine";
import { normalizeModelError } from "./model-errors";
import { AI_SYSTEM_PROMPT } from "./contracts";
export async function generateStructured<T>(request: GenerationRequest<T>) {
  const context = await requireGroupContext(request.groupId);
  if (context.userId !== request.userId)
    throw new AppError("FORBIDDEN", "Please sign in again.", 403);
  const model = process.env.AI_GATEWAY_MODEL;
  if (
    !model ||
    (!process.env.AI_GATEWAY_API_KEY && !process.env.VERCEL_OIDC_TOKEN)
  )
    throw new AppError(
      "AI_NOT_CONFIGURED",
      "AI generation isn’t configured yet. Ask the workspace owner to finish setup.",
      503,
    );
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  if (!key || !url)
    throw new AppError(
      "AI_NOT_CONFIGURED",
      "The AI usage store isn’t configured yet.",
      503,
    );
  const admin = createSupabaseClient<Database>(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const store: AiStore = {
    consume: (userId, groupId, kind) =>
      callRpc(
        "ai_consume_quota",
        { p_user_id: userId, p_group_id: groupId, p_kind: kind },
        z.object({ allowed: z.boolean(), retryAfter: z.number() }),
        admin,
      ),
    read: (key, groupId) =>
      callRpc(
        "ai_read_cache",
        { p_key: key, p_group_id: groupId },
        z.unknown().nullable(),
        admin,
      ),
    write: async (key, groupId, value, ttlSeconds) => {
      await callRpc(
        "ai_write_cache",
        { p_key: key, p_group_id: groupId, p_value: value, p_ttl: ttlSeconds },
        z.unknown(),
        admin,
      );
    },
  };
  const adapter: ModelAdapter = {
    generate: async (input, selectedModel) => {
      try {
        const result = await generateText({
          model: selectedModel,
          system: `${AI_SYSTEM_PROMPT}\n${input.system}`,
          prompt: JSON.stringify(input.input),
          output: Output.object({ schema: input.schema }),
          abortSignal: AbortSignal.timeout(45_000),
          maxRetries: 1,
          maxOutputTokens: 6000,
        });
        console.info("AI usage", {
          operation: input.operation,
          model: selectedModel,
          inputTokens: result.usage.inputTokens,
          outputTokens: result.usage.outputTokens,
          totalTokens: result.usage.totalTokens,
        });
        return result.output;
      } catch (error) {
        normalizeModelError(error);
      }
    },
  };
  return createGenerator(store, adapter, model)(request);
}
