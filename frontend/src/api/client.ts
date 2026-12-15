/** The one place the app talks HTTP: JSON over same-origin `/api/*`. */

/** An API failure. `network` means no answer at all; `status` 0 then. */
export class ApiError extends Error {
  readonly code: string;
  readonly status: number;

  constructor(code: string, status: number, message: string) {
    super(message);
    this.name = "ApiError";
    this.code = code;
    this.status = status;
  }

  /** No connection or a server that is down: the caller treats it as offline. */
  get unavailable(): boolean {
    return this.code === "network" || this.status >= 500;
  }
}

/** Reads the `{ error: { code, message } }` body, whatever else arrived. */
async function errorOf(response: Response): Promise<ApiError> {
  try {
    const body: unknown = await response.json();
    const error = (body as { error?: { code?: unknown; message?: unknown } }).error;
    if (error && typeof error.code === "string") {
      return new ApiError(error.code, response.status, typeof error.message === "string" ? error.message : error.code);
    }
  } catch {
    // Not JSON: fall through.
  }
  return new ApiError("http_error", response.status, `HTTP ${response.status}`);
}

async function request<T>(
  method: "GET" | "POST" | "DELETE",
  path: string,
  token?: string,
  body?: unknown,
  signal?: AbortSignal,
): Promise<T> {
  let response: Response;
  try {
    response = await fetch(path, {
      method,
      headers: {
        ...(body === undefined ? {} : { "Content-Type": "application/json" }),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: body === undefined ? undefined : JSON.stringify(body),
      signal,
    });
  } catch {
    throw new ApiError("network", 0, "No connection");
  }
  if (!response.ok) throw await errorOf(response);
  if (response.status === 204) return undefined as T;
  return (await response.json()) as T;
}

/** POSTs `body` as JSON and returns the JSON answer. Never logs the body. */
export function postJson<T>(path: string, body: unknown, token?: string, signal?: AbortSignal): Promise<T> {
  return request<T>("POST", path, token, body, signal);
}

/** GETs the JSON answer. */
export function getJson<T>(path: string, token?: string): Promise<T> {
  return request<T>("GET", path, token);
}

/** DELETEs with a JSON body (the one request that needs the password again). Never logs the body. */
export function deleteJson(path: string, body: unknown, token?: string): Promise<void> {
  return request<void>("DELETE", path, token, body);
}
