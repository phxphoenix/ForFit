import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { ensureDbReady } from "@/db";
import { getSessionUser } from "@/features/auth/server/session";
import { RescueClient } from "@/features/rescue/components/RescueClient";
import { listRescueRoutines } from "@/features/rescue/server/rescue-service";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Komnata Oddechu — Sesje ratunkowe | ForFit",
};

type RatunkowePageProps = {
  searchParams?: Promise<{ slug?: string }>;
};

export default async function RatunkowePage({
  searchParams,
}: RatunkowePageProps) {
  const user = await getSessionUser();
  if (!user) {
    redirect("/login");
  }

  const resolvedParams = searchParams ? await searchParams : {};
  const initialSlug = resolvedParams.slug?.trim() || null;

  const db = await ensureDbReady();
  const routines = await listRescueRoutines(db);

  return (
    <RescueClient
      userId={user.id}
      routines={routines}
      initialSlug={initialSlug}
    />
  );
}
