import { describe, it, expect, vi } from "vitest";
import { z } from "zod";
import { createGenerator, generationKey } from "./engine";
import type { AiStore, GenerationRequest } from "./contracts";
const request: GenerationRequest<{ title: string }> = {
  operation: "assignment-intake",
  userId: "u1",
  groupId: "g1",
  input: { text: "A project", revision: 1 },
  system: "Create a task",
  promptVersion: "1",
  schemaVersion: "1",
  schema: z.object({ title: z.string() }),
};
function setup() {
  const entries = new Map<string, unknown>();
  const store: AiStore = {
    consume: vi.fn(async () => ({ allowed: true, retryAfter: 0 })),
    read: vi.fn(async (key) => entries.get(key) ?? null),
    write: vi.fn(async (key, _group, value) => {
      entries.set(key, value);
    }),
  };
  const adapter = { generate: vi.fn(async () => ({ title: "Research" })) };
  return {
    store,
    adapter,
    generate: createGenerator(store, adapter, "configured/model"),
  };
}
describe("shared generation", () => {
  it("validates and caches a response without repeating the model call", async () => {
    const { generate, adapter, store } = setup();
    expect((await generate(request)).cached).toBe(false);
    expect((await generate(request)).cached).toBe(true);
    expect(adapter.generate).toHaveBeenCalledTimes(1);
    expect(store.consume).toHaveBeenCalledTimes(3);
  });
  it("isolates caches by group, user, prompt, schema, model and context", () => {
    const key = generationKey(request, "m");
    for (const patch of [
      { groupId: "g2" },
      { userId: "u2" },
      { promptVersion: "2" },
      { schemaVersion: "2" },
      { input: { revision: 2 } },
    ])
      expect(generationKey({ ...request, ...patch }, "m")).not.toBe(key);
    expect(generationKey(request, "other")).not.toBe(key);
  });
  it("uses canonical object ordering", () => {
    expect(generationKey({ ...request, input: { a: 1, b: 2 } }, "m")).toBe(
      generationKey({ ...request, input: { b: 2, a: 1 } }, "m"),
    );
  });
  it("does not call provider or cache on a quota rejection", async () => {
    const { generate, adapter, store } = setup();
    vi.mocked(store.consume).mockResolvedValue({
      allowed: false,
      retryAfter: 60,
    });
    await expect(generate(request)).rejects.toMatchObject({
      status: 429,
      retryAfter: 60,
    });
    expect(adapter.generate).not.toHaveBeenCalled();
    expect(store.write).not.toHaveBeenCalled();
  });
  it("never caches invalid model output", async () => {
    const { generate, adapter, store } = setup();
    adapter.generate.mockResolvedValue({ title: 42 } as unknown as {
      title: string;
    });
    await expect(generate(request)).rejects.toMatchObject({
      code: "INVALID_AI_OUTPUT",
    });
    expect(store.write).not.toHaveBeenCalled();
  });
  it("does not bypass a broken quota store", async () => {
    const { generate, adapter, store } = setup();
    vi.mocked(store.consume).mockRejectedValue(new Error("offline"));
    await expect(generate(request)).rejects.toThrow();
    expect(adapter.generate).not.toHaveBeenCalled();
  });
  it("rejects excessive input before spending quota", async () => {
    const { generate, store } = setup();
    await expect(
      generate({ ...request, input: "x".repeat(80001) }),
    ).rejects.toMatchObject({ status: 413 });
    expect(store.consume).not.toHaveBeenCalled();
  });
});
