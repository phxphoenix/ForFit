import { NextResponse } from "next/server";
import type { z } from "zod";
import { DEFAULT_LOCALE, type Locale } from "@/lib/i18n/config";
import {
  localizeErrorMessage,
  localizeFieldErrors,
} from "@/lib/i18n/messages/errors";
import { logger } from "@/lib/logger";

export type ApiSuccess<T> = {
  ok: true;
  data: T;
};

export type ApiErrorCode =
  | "VALIDATION_ERROR"
  | "UNAUTHORIZED"
  | "FORBIDDEN"
  | "NOT_FOUND"
  | "CONFLICT"
  | "INTERNAL_ERROR";

export type ApiFailure = {
  ok: false;
  code: ApiErrorCode;
  message: string;
  fieldErrors?: Record<string, string[]>;
};

export type ApiResponse<T> = ApiSuccess<T> | ApiFailure;

export class AppHttpError extends Error {
  readonly code: ApiErrorCode;
  readonly status: number;
  readonly fieldErrors?: Record<string, string[]>;

  constructor(
    code: ApiErrorCode,
    message: string,
    status: number,
    fieldErrors?: Record<string, string[]>
  ) {
    super(message);
    this.name = "AppHttpError";
    this.code = code;
    this.status = status;
    this.fieldErrors = fieldErrors;
  }
}

export class UnauthorizedError extends AppHttpError {
  constructor(message = "Wymagane jest zalogowanie się.") {
    super("UNAUTHORIZED", message, 401);
  }
}

export class ForbiddenError extends AppHttpError {
  constructor(message = "Brak uprawnień do wykonania tej operacji.") {
    super("FORBIDDEN", message, 403);
  }
}

export class NotFoundError extends AppHttpError {
  constructor(message = "Nie znaleziono żądanego zasobu.") {
    super("NOT_FOUND", message, 404);
  }
}

export class ConflictError extends AppHttpError {
  constructor(message = "Zasób o podanych danych już istnieje.") {
    super("CONFLICT", message, 409);
  }
}

export class ValidationError extends AppHttpError {
  constructor(
    message = "Sprawdź poprawność wprowadzonych danych.",
    fieldErrors?: Record<string, string[]>
  ) {
    super("VALIDATION_ERROR", message, 400, fieldErrors);
  }
}

export function okResponse<T>(
  data: T,
  status = 200,
  init?: ResponseInit
): NextResponse<ApiSuccess<T>> {
  return NextResponse.json({ ok: true, data }, { ...init, status });
}

export function errorResponse(
  code: ApiErrorCode,
  message: string,
  status: number,
  fieldErrors?: Record<string, string[]>,
  locale: Locale = DEFAULT_LOCALE
): NextResponse<ApiFailure> {
  const localizedMessage = localizeErrorMessage(message, locale);
  const localizedFields = localizeFieldErrors(fieldErrors, locale);
  const body: ApiFailure = localizedFields
    ? { ok: false, code, message: localizedMessage, fieldErrors: localizedFields }
    : { ok: false, code, message: localizedMessage };
  return NextResponse.json(body, { status });
}

export function zodErrorToFieldErrors(error: z.ZodError): Record<string, string[]> {
  const fieldErrors: Record<string, string[]> = {};
  for (const issue of error.issues) {
    const key = issue.path.length > 0 ? issue.path.join(".") : "_form";
    const list = fieldErrors[key] ?? [];
    list.push(issue.message);
    fieldErrors[key] = list;
  }
  return fieldErrors;
}

export async function readJsonBody<T>(
  req: Request,
  schema: z.ZodType<T>,
  locale: Locale = DEFAULT_LOCALE
): Promise<
  | { ok: true; data: T }
  | { ok: false; response: NextResponse<ApiFailure> }
> {
  let rawBody: unknown;
  try {
    rawBody = await req.json();
  } catch {
    return {
      ok: false,
      response: errorResponse(
        "VALIDATION_ERROR",
        "Nieprawidłowy format danych JSON.",
        400,
        undefined,
        locale
      ),
    };
  }

  const parsed = schema.safeParse(rawBody);
  if (!parsed.success) {
    return {
      ok: false,
      response: errorResponse(
        "VALIDATION_ERROR",
        "Sprawdź poprawność wprowadzonych danych.",
        400,
        zodErrorToFieldErrors(parsed.error),
        locale
      ),
    };
  }

  return { ok: true, data: parsed.data };
}

export function handleApiError(
  err: unknown,
  context: {
    route: string;
    requestId?: string;
    userId?: string | null;
    locale?: Locale;
  }
): NextResponse<ApiFailure> {
  const locale = context.locale ?? DEFAULT_LOCALE;
  if (err instanceof AppHttpError) {
    return errorResponse(err.code, err.message, err.status, err.fieldErrors, locale);
  }

  logger.error("api_unhandled_error", {
    route: context.route,
    requestId: context.requestId,
    userId: context.userId ?? null,
    status: 500,
    errorName: err instanceof Error ? err.name : "UnknownError",
    message: err instanceof Error ? err.message : "Unexpected error",
  });

  return errorResponse(
    "INTERNAL_ERROR",
    "Wystąpił nieoczekiwany błąd serwera. Spróbuj ponownie za chwilę.",
    500,
    undefined,
    locale
  );
}
