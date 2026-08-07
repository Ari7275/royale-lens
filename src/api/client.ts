import { sleep } from "../utils/concurrency.js";

export class ClashRoyaleApiError extends Error {
  readonly status: number;
  readonly body: unknown;

  constructor(message: string, status: number, body: unknown) {
    super(message);
    this.name = "ClashRoyaleApiError";
    this.status = status;
    this.body = body;
  }
}

export type ClashRoyaleClientOptions = {
  baseUrl: string;
  token: string;
  maxRetries?: number;
  minDelayMs?: number;
};

export class ClashRoyaleClient {
  private readonly baseUrl: string;
  private readonly token: string;
  private readonly maxRetries: number;
  private readonly minDelayMs: number;
  private lastRequestAt = 0;

  constructor(options: ClashRoyaleClientOptions) {
    this.baseUrl = options.baseUrl.replace(/\/+$/, "");
    this.token = options.token;
    this.maxRetries = options.maxRetries ?? 5;
    this.minDelayMs = options.minDelayMs ?? 250;
  }

  async getJson<T>(path: string, query?: Record<string, string | number | undefined>): Promise<T> {
    const url = new URL(`${this.baseUrl}${path.startsWith("/") ? path : `/${path}`}`);
    if (query) {
      for (const [key, value] of Object.entries(query)) {
        if (value !== undefined) {
          url.searchParams.set(key, String(value));
        }
      }
    }

    let attempt = 0;
    while (true) {
      await this.throttle();
      const response = await fetch(url, {
        headers: {
          Accept: "application/json",
          Authorization: `Bearer ${this.token}`,
        },
      });

      const text = await response.text();
      let body: unknown = null;
      if (text) {
        try {
          body = JSON.parse(text);
        } catch {
          body = text;
        }
      }

      if (response.ok) {
        return body as T;
      }

      const retryable = response.status === 429 || response.status >= 500;
      if (!retryable || attempt >= this.maxRetries) {
        throw new ClashRoyaleApiError(
          `Clash Royale API ${response.status} for ${url.pathname}: ${summarizeBody(body)}`,
          response.status,
          body,
        );
      }

      const retryAfterHeader = response.headers.get("retry-after");
      const retryAfterMs = retryAfterHeader ? Number(retryAfterHeader) * 1000 : NaN;
      const backoffMs = Number.isFinite(retryAfterMs)
        ? retryAfterMs
        : Math.min(30_000, 1000 * 2 ** attempt);
      attempt += 1;
      console.warn(
        `API ${response.status} on ${url.pathname}; retry ${attempt}/${this.maxRetries} in ${backoffMs}ms`,
      );
      await sleep(backoffMs);
    }
  }

  private async throttle(): Promise<void> {
    const elapsed = Date.now() - this.lastRequestAt;
    const wait = this.minDelayMs - elapsed;
    if (wait > 0) {
      await sleep(wait);
    }
    this.lastRequestAt = Date.now();
  }
}

function summarizeBody(body: unknown): string {
  if (body && typeof body === "object") {
    const record = body as { reason?: string; message?: string };
    return [record.reason, record.message].filter(Boolean).join(" — ") || JSON.stringify(body);
  }
  return String(body ?? "empty body");
}
