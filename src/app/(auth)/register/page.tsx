import { redirect } from "next/navigation";
import { AuthFormCard } from "@/features/auth/components/AuthFormCard";
import { getSessionUser } from "@/features/auth/server/session";

export default async function RegisterPage() {
  const user = await getSessionUser();
  if (user) {
    redirect("/");
  }

  return (
    <main className="flex min-h-[100dvh] flex-col items-center justify-center bg-canvas px-4 py-6 pt-[calc(1.5rem+env(safe-area-inset-top))] pb-[calc(1.5rem+env(safe-area-inset-bottom))] sm:px-6 lg:px-10">
      <AuthFormCard mode="register" />
    </main>
  );
}
