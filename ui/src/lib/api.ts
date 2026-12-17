import { API_URL } from '@/lib/utils';

type QueryParams = Record<string, string | number | boolean | null | undefined>;

const normalizeEndpoint = (endpoint: string) => endpoint.replace(/^\/+/, '');

export const buildApiUrl = (
  endpoint: string,
  queryParams: QueryParams = {}
) => {
  const query = new URLSearchParams();

  Object.entries(queryParams).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== '') {
      query.set(key, String(value));
    }
  });

  const queryString = query.toString();
  const baseUrl = `${API_URL}/${normalizeEndpoint(endpoint)}`;
  return queryString ? `${baseUrl}?${queryString}` : baseUrl;
};

const getResponseText = async (response: Response) => {
  try {
    return await response.text();
  } catch {
    return '';
  }
};

// The api's error body: a ProblemDetail, with the machine-readable `error`
// code beside the human-readable `detail`, which becomes the ApiError's
// message. Older endpoints send `message`.
interface ErrorBody {
  error?: unknown;
  message?: unknown;
  detail?: unknown;
  title?: unknown;
}

const parseErrorBody = (bodyText: string): ErrorBody | null => {
  try {
    const parsed: unknown = JSON.parse(bodyText);
    return typeof parsed === 'object' && parsed !== null ? parsed : null;
  } catch {
    return null;
  }
};

const firstString = (...values: unknown[]) =>
  values.find((value): value is string => typeof value === 'string');

const parseErrorMessage = (response: Response, bodyText: string) => {
  if (!bodyText) {
    return response.statusText || `HTTP ${response.status}`;
  }
  const body = parseErrorBody(bodyText);
  return (
    firstString(body?.detail, body?.message, body?.title, body?.error) ??
    bodyText
  );
};

export class ApiError extends Error {
  readonly status: number | undefined;
  readonly statusText: string | undefined;
  readonly body: string | undefined;

  constructor(
    message: string,
    {
      status,
      statusText,
      body,
    }: { status?: number; statusText?: string; body?: string } = {}
  ) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.statusText = statusText;
    this.body = body;
  }

  // The ProblemDetail `error` code, such as ACCOUNT_NOT_VERIFIED. Branch on
  // this, not on the status alone.
  get code(): string | undefined {
    const body = this.body ? parseErrorBody(this.body) : null;
    return typeof body?.error === 'string' ? body.error : undefined;
  }
}

export interface ApiFetchOptions extends Omit<RequestInit, 'headers'> {
  query?: QueryParams;
  headers?: Record<string, string>;
}

// A request to the api with its credentials and error shape. Resolves to the
// response when it is ok; throws an ApiError carrying the body otherwise.
export const apiFetch = async (
  endpoint: string,
  options: ApiFetchOptions = {}
) => {
  const { query, headers, ...fetchOptions } = options;
  const response = await fetch(buildApiUrl(endpoint, query), {
    ...fetchOptions,
    credentials: fetchOptions.credentials ?? 'same-origin',
    headers: {
      Accept: 'application/json',
      ...headers,
    },
  });

  if (!response.ok) {
    const body = await getResponseText(response);
    throw new ApiError(parseErrorMessage(response, body), {
      status: response.status,
      statusText: response.statusText,
      body,
    });
  }

  return response;
};

// A JSON request body, with its content type.
export const jsonBody = (value: unknown) => ({
  body: JSON.stringify(value),
  headers: { 'Content-Type': 'application/json' },
});

export const apiFetchJson = async <T>(
  endpoint: string,
  options: ApiFetchOptions = {}
): Promise<T> => {
  const response = await apiFetch(endpoint, options);

  if (response.status === 204) {
    return null as T;
  }

  try {
    return (await response.json()) as T;
  } catch (error) {
    const reason = error instanceof Error ? error.message : String(error);
    throw new ApiError(`Invalid JSON response from ${endpoint}: ${reason}`, {
      status: response.status,
      statusText: response.statusText,
    });
  }
};
