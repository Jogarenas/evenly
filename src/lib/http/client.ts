export async function postJson<T>(url: string, body: unknown): Promise<T> {
  return fetchResult<T>(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
}
export async function fetchResult<T>(
  url: string,
  init?: RequestInit,
): Promise<T> {
  const response = await fetch(url, init);
  const data = await response.json().catch(() => null);
  if (!response.ok)
    throw new Error(
      data?.error?.message ?? "The request failed. Please try again.",
    );
  return data as T;
}
