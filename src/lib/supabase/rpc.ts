import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/types/database";
import { createClient } from "./server";
import { AppError } from "@/lib/http/errors";
import type { z } from "zod";
// New RPCs validate their JSON result at runtime; regenerate database.ts after local migrations.
export async function callRpc<T>(
  name: string,
  args: Record<string, unknown>,
  schema: z.ZodType<T>,
  client?: SupabaseClient<Database>,
): Promise<T> {
  const db = client ?? (await createClient());
  const invoke = db.rpc.bind(db) as unknown as (
    name: string,
    args: Record<string, unknown>,
  ) => Promise<{
    data: unknown;
    error: { code: string; message: string } | null;
  }>;
  const { data, error } = await invoke(name, args);
  if (error) {
    console.warn("Database RPC failed", { operation: name, code: error.code });
    if (error.code === "42501")
      throw new AppError(
        "FORBIDDEN",
        "You don’t have access to this group.",
        403,
      );
    if (error.code === "40001" || error.code === "23505")
      throw new AppError(
        "CONFLICT",
        "The project changed or this request was already used. Refresh and review again.",
        409,
      );
    if (["22023", "22007", "23514", "22P02"].includes(error.code))
      throw new AppError(
        "INVALID_INPUT",
        "Please check the reviewed items, owners, and dates.",
        400,
      );
    throw new AppError(
      "DATABASE_UNAVAILABLE",
      "The workspace couldn’t complete this request. Please try again.",
      503,
    );
  }
  return schema.parse(data);
}
