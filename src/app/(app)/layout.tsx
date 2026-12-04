import { redirect } from "next/navigation";
import { getSessionUser } from "@/features/auth/server/session";

export default async function AuthenticatedAppLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const user = await getSessionUser();
  if (!user) {
    redirect("/login");
  }

  return (
    <div className="min-h-[100dvh] bg-canvas text-ink pt-[env(safe-area-inset-top)] pb-[calc(4.5rem+env(safe-area-inset-bottom))]">
      <main className="mx-auto w-full max-w-xl px-4 py-5">{children}</main>
    </div>
  );
}
