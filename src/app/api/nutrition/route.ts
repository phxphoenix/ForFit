import { ensureDbReady } from "@/db";
import { requireSessionUser } from "@/features/auth/server/session";
import {
  NutritionDateQuerySchema,
  NutritionDeleteInputSchema,
  NutritionLogInputSchema,
} from "@/features/nutrition/contracts";
import {
  deleteNutritionOrHydrationEntry,
  getDailyNutritionSummary,
  logNutritionOrHydration,
} from "@/features/nutrition/server/nutrition-service";
import {
  errorResponse,
  handleApiError,
  okResponse,
  readJsonBody,
  zodErrorToFieldErrors,
} from "@/lib/api";

export async function GET(req: Request) {
  try {
    const user = await requireSessionUser(req);
    const url = new URL(req.url);
    const rawDate = url.searchParams.get("date");

    const queryParsed = NutritionDateQuerySchema.safeParse({
      date: rawDate === null ? undefined : rawDate,
    });
    if (!queryParsed.success) {
      return errorResponse(
        "VALIDATION_ERROR",
        "Podaj poprawną datę w formacie RRRR-MM-DD.",
        400,
        zodErrorToFieldErrors(queryParsed.error)
      );
    }

    const db = await ensureDbReady();
    const summary = await getDailyNutritionSummary(
      db,
      user.id,
      queryParsed.data.date
    );
    return okResponse(summary, 200);
  } catch (err) {
    return handleApiError(err, { route: "/api/nutrition" });
  }
}

export async function POST(req: Request) {
  try {
    const user = await requireSessionUser(req);
    const body = await readJsonBody(req, NutritionLogInputSchema);
    if (!body.ok) {
      return body.response;
    }

    const db = await ensureDbReady();
    const summary = await logNutritionOrHydration(db, user.id, body.data);
    return okResponse(summary, 201);
  } catch (err) {
    return handleApiError(err, { route: "/api/nutrition" });
  }
}

export async function DELETE(req: Request) {
  try {
    const user = await requireSessionUser(req);
    const body = await readJsonBody(req, NutritionDeleteInputSchema);
    if (!body.ok) {
      return body.response;
    }

    const db = await ensureDbReady();
    const summary = await deleteNutritionOrHydrationEntry(
      db,
      user.id,
      body.data
    );
    return okResponse(summary, 200);
  } catch (err) {
    return handleApiError(err, { route: "/api/nutrition" });
  }
}
