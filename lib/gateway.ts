/**
 * Server-side access to the public API Gateway.
 *
 * The browser never talks to Spring services directly: every call goes through
 * the gateway, which validates the JWT and enforces ownership.
 */
export const gatewayUrl = (
  process.env.API_GATEWAY_URL ?? "http://localhost:8080"
).replace(/\/+$/, "");

type GatewayInit = RequestInit & { token?: string | null };

export async function gatewayFetch(path: string, init: GatewayInit = {}) {
  const { token, ...rest } = init;
  const headers = new Headers(rest.headers);
  headers.set("accept", "application/json");
  if (rest.body !== undefined && !headers.has("content-type")) {
    headers.set("content-type", "application/json");
  }
  if (token) {
    headers.set("authorization", `Bearer ${token}`);
  }
  return fetch(`${gatewayUrl}${path}`, {
    ...rest,
    headers,
    cache: "no-store",
  });
}

export class GatewayError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message);
    this.name = "GatewayError";
  }
}

export async function gatewayJson<T>(
  path: string,
  init: GatewayInit = {},
): Promise<T> {
  const response = await gatewayFetch(path, init);
  if (!response.ok) {
    throw new GatewayError(`Gateway responded ${response.status}`, response.status);
  }
  return (await response.json()) as T;
}
