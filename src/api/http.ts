import { z } from "zod";

/**
 * Backend url used in production, used if no other backend url is configured.
 */
const prodBackendUrl = "https://apis.simrail.tools";

/**
 * The base url of the REST api. Can be overridden using the VITE_API_BASE_URL environment variable
 * (for example in a .env.local file) to use a local backend during development.
 */
export const apiBaseUrl: string = import.meta.env.VITE_API_BASE_URL || prodBackendUrl;

/**
 * Error codes that can be returned by the backend in a problem detail response.
 */
export type ApiErrorCode =
  | "INVALID_REQUEST"
  | "INVALID_CURSOR"
  | "INVALID_TIME_WINDOW"
  | "MISSING_SEARCH_CRITERIA"
  | "JOURNEY_NOT_FOUND"
  | "SERVER_NOT_FOUND"
  | "DISPATCH_POST_NOT_FOUND"
  | "POINT_NOT_FOUND"
  | "RAILCAR_NOT_FOUND"
  | "VEHICLE_SEQUENCE_NOT_FOUND"
  | "ROUTE_NOT_FOUND"
  | "NOT_FOUND"
  | "INTERNAL_ERROR";

/**
 * A RFC 9457 problem detail as returned by the backend.
 */
type ProblemDetailBody = {
  type?: string;
  title?: string;
  status?: number;
  detail?: string;
  instance?: string;
  code?: ApiErrorCode;
  errors?: { field: string; message: string }[];
};

/**
 * Error thrown when the backend responds with a non-successful status code.
 */
export class ApiError extends Error {
  readonly status: number;
  readonly title?: string;
  readonly detail?: string;
  readonly code?: ApiErrorCode;
  readonly errors: { field: string; message: string }[];

  constructor(status: number, problem: ProblemDetailBody | undefined) {
    const message = [problem?.title, problem?.detail].filter(Boolean).join(": ") || `Request failed with ${status}`;
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.title = problem?.title;
    this.detail = problem?.detail;
    this.code = problem?.code;
    this.errors = problem?.errors ?? [];
  }
}

/**
 * Reads the body of the given response, parsing it as json if the response has a json content type.
 * @param response the response to read the body of.
 */
const readBody = async (response: Response): Promise<unknown> => {
  if (response.status === 204 || response.status === 304) {
    return undefined;
  }

  const contentType = response.headers.get("content-type") ?? "";
  if (contentType.includes("json")) {
    return response.json();
  }

  const text = await response.text();
  return text.length > 0 ? text : undefined;
};

/**
 * Error thrown when a response of the backend does not match the schema described by the api spec.
 */
export class ApiValidationError extends Error {
  readonly path: string;
  readonly issues: z.core.$ZodIssue[];

  constructor(path: string, error: z.ZodError) {
    super(`Response of ${path} does not match the api spec:\n${z.prettifyError(error)}`);
    this.name = "ApiValidationError";
    this.path = path;
    this.issues = error.issues;
  }
}

/**
 * Options for a request against the REST api. The generated orval client passes the zod schema of the expected
 * response body as `schema`, which is used to validate the response.
 */
export type HttpRequestInit = RequestInit & {
  schema?: z.ZodType;
};

/**
 * Executes a request against the REST api, used by the generated orval client. Throws an {@link ApiError} if the
 * backend responds with a non-successful status code, and an {@link ApiValidationError} if the response body does
 * not match the schema given by the generated client.
 * @param path the path (including the query string) of the request.
 * @param init the request options.
 */
export const httpRequest = async <T>(path: string, init?: HttpRequestInit): Promise<T> => {
  const { schema, ...requestInit } = init ?? {};
  const response = await fetch(`${apiBaseUrl}${path}`, requestInit);
  const body = await readBody(response);
  if (!response.ok && response.status !== 304) {
    throw new ApiError(response.status, body as ProblemDetailBody | undefined);
  }

  if (schema && body !== undefined) {
    const result = schema.safeParse(body);
    if (!result.success) {
      throw new ApiValidationError(path, result.error);
    }

    return result.data as T;
  }

  return body as T;
};

export default httpRequest;
