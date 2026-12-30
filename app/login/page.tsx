import type { Metadata } from "next";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { sanitizeNextPath } from "@/lib/auth-utils";
import { LoginForm } from "@/components/login-form";

export const metadata: Metadata = {
  title: "Login - Bucks Sauce",
  description: "Log in to your Bucks Sauce account.",
  robots: {
    index: false,
    follow: false,
  },
};

export const dynamic = "force-dynamic";

type LoginPageProps = {
  searchParams: Promise<{
    next?: string;
    registered?: string;
    username?: string;
  }>;
};

export default async function LoginPage({ searchParams }: LoginPageProps) {
  const params = await searchParams;
  const nextPath = sanitizeNextPath(params.next);
  const registered = params.registered === "1";

  const session = await auth.api
    .getSession({ headers: await headers() })
    .catch(() => null);

  if (session?.user) {
    redirect(nextPath);
  }

  return (
    <LoginForm
      nextPath={nextPath}
      registered={registered}
      initialIdentifier={registered ? params.username ?? "" : ""}
    />
  );
}
