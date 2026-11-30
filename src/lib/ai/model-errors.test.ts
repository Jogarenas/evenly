import { it, expect } from "vitest";
import { APICallError, RetryError } from "ai";
import {
  GatewayInternalServerError,
  GatewayRateLimitError,
} from "@ai-sdk/gateway";
import { normalizeModelError } from "./model-errors";
it("maps provider quota failures without returning provider text", () => {
  const error = new APICallError({
    message: "sensitive upstream detail",
    url: "https://provider.test",
    requestBodyValues: {},
    statusCode: 429,
    responseHeaders: { "retry-after": "20" },
  });
  expect(() => normalizeModelError(error)).toThrow("The AI provider is busy");
  try {
    normalizeModelError(error);
  } catch (mapped) {
    expect(mapped).toMatchObject({ status: 429, retryAfter: 20 });
    expect(String(mapped)).not.toContain("sensitive");
  }
});
it("distinguishes exhausted credits from provider availability", () => {
  const error = new APICallError({
    message: "credit detail",
    url: "https://provider.test",
    requestBodyValues: {},
    statusCode: 402,
  });
  expect(() => normalizeModelError(error)).toThrow(
    "AI credits or the configured spending budget are exhausted",
  );
});

it("preserves quota classification after the SDK retry budget is exhausted", () => {
  const upstream = new APICallError({
    message: "provider detail",
    url: "https://provider.test",
    requestBodyValues: {},
    statusCode: 429,
  });
  const error = new RetryError({
    message: "retried",
    reason: "maxRetriesExceeded",
    errors: [upstream],
  });
  expect(() => normalizeModelError(error)).toThrow("The AI provider is busy");
});

it("explains invalid Gateway credentials without exposing the key", () => {
  const error = new Error("private upstream details");
  error.name = "GatewayAuthenticationError";
  expect(() => normalizeModelError(error)).toThrow(
    "The AI Gateway key was not accepted",
  );
});

it("explains Gateway account verification blocks without exposing provider text", () => {
  const error = new GatewayInternalServerError({
    statusCode: 403,
    message: "private upstream details",
  });
  expect(() => normalizeModelError(error)).toThrow(
    "check account verification and billing setup",
  );
});

it("handles native Gateway rate limits and exhausted credits", () => {
  expect(() => normalizeModelError(new GatewayRateLimitError())).toThrow(
    "The AI provider is busy",
  );
  expect(() =>
    normalizeModelError(new GatewayInternalServerError({ statusCode: 402 })),
  ).toThrow("AI credits or the configured spending budget are exhausted");
});
