import type { Metadata } from "next";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { SignupForm } from "@/components/signup-form";

export const metadata: Metadata = {
  title: "Create Account - Bucks Sauce",
  description: "Create a Bucks Sauce account for faster checkout and forms.",
  robots: {
    index: false,
    follow: false,
  },
};

export const dynamic = "force-dynamic";

export default async function SignupPage() {
  const session = await auth.api
    .getSession({ headers: await headers() })
    .catch(() => null);

  if (session?.user) {
    redirect("/");
  }

  return <SignupForm />;
}
