/** HTTP helpers for vendor enrichment ingest. */

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export function requireAPIKey(
  key: string | null | undefined,
  providerName: string
): asserts key is string {
  if (!key) {
    throw new Error(`${providerName}: No API key configured.`);
  }
}

export async function assertResponseOk(response: Response, providerName: string): Promise<void> {
  if (response.ok) return;
  const body = await response.text().catch(() => '');
  throw new Error(
    `${providerName} API error: ${response.status} ${response.statusText}${body ? ` — ${body.slice(0, 200)}` : ''}`
  );
}

export interface RateLimitRetryOptions {
  providerName: string;
  maxRetries?: number;
  baseDelayMs?: number;
}

export async function retryOn429(
  fetchFn: () => Promise<Response>,
  options: RateLimitRetryOptions
): Promise<Response> {
  const { providerName, maxRetries = 3, baseDelayMs = 1000 } = options;
  let lastResponse: Response | undefined;

  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    const response = await fetchFn();
    if (response.status !== 429) {
      return response;
    }
    lastResponse = response;
    if (attempt < maxRetries) {
      await delay(baseDelayMs * 2 ** attempt);
    }
  }

  throw new Error(
    `${providerName} API error: 429 - Too Many Requests (max retries exceeded)`
  );
}
