import type { z } from "zod";
export type AiOperation =
  "assignment-intake" | "meeting-action-items" | "task-allocation";
export interface GenerationRequest<T> {
  operation: AiOperation;
  userId: string;
  groupId: string;
  promptVersion: string;
  schemaVersion: string;
  input: unknown;
  system: string;
  schema: z.ZodType<T>;
  ttlSeconds?: number;
}
export interface GenerationResult<T> {
  data: T;
  cached: boolean;
  requestId: string;
}
export interface AiStore {
  consume(
    userId: string,
    groupId: string,
    kind: "request" | "generation",
  ): Promise<{ allowed: boolean; retryAfter: number }>;
  read(key: string, groupId: string): Promise<unknown | null>;
  write(
    key: string,
    groupId: string,
    value: unknown,
    ttlSeconds: number,
  ): Promise<void>;
}
export interface ModelAdapter {
  generate<T>(request: GenerationRequest<T>, model: string): Promise<unknown>;
}
