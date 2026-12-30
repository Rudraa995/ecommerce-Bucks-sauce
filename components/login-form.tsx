"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Eye, EyeOff, LoaderCircle } from "lucide-react";
import { AuthShell } from "@/components/auth-shell";
import { authClient } from "@/lib/auth-client";

type LoginFormProps = {
  nextPath: string;
  initialIdentifier?: string;
  registered?: boolean;
};

function loginErrorMessage(message?: string, code?: string): string {
  const key = `${code ?? ""} ${message ?? ""}`.toLowerCase();
  if (
    key.includes("invalid") ||
    key.includes("not found") ||
    key.includes("credential")
  ) {
    return "Incorrect email/username or password. Please try again.";
  }
  if (key.includes("too many") || key.includes("rate")) {
    return "Too many attempts. Please wait a moment and try again.";
  }
  return message || "Could not sign you in right now. Please try again.";
}

export function LoginForm({
  nextPath,
  initialIdentifier = "",
  registered = false,
}: LoginFormProps) {
  const router = useRouter();
  const [identifier, setIdentifier] = useState(initialIdentifier);
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);

    const login = identifier.trim();
    if (!login || !password) {
      setError("Enter your email or username and password.");
      return;
    }

    setSubmitting(true);
    try {
      const isEmail = login.includes("@");
      const result = isEmail
        ? await authClient.signIn.email({
            email: login,
            password,
            rememberMe: true,
          })
        : await authClient.signIn.username({
            username: login,
            password,
            rememberMe: true,
          });

      if (result.error) {
        setError(loginErrorMessage(result.error.message, result.error.code));
        return;
      }

      router.replace(nextPath);
      router.refresh();
    } catch {
      setError("Could not sign you in right now. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthShell
      title="Welcome back."
      subtitle="Log in to check out faster and send us forms without typing your details every time."
      footer={
        <>
          New user?{" "}
          <Link
            href="/signup"
            className="font-medium text-[#F5E4C7] underline decoration-[#F5E4C7]/40 underline-offset-4 transition-colors hover:decoration-[#F5E4C7] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#F5E4C7]"
          >
            Create an account
          </Link>
        </>
      }
    >
      {registered && (
        <p
          role="status"
          className="mb-5 rounded-[10px] border border-[#F5E4C7]/30 bg-[#F5E4C7]/10 px-4 py-3 text-[14px] leading-[1.45] text-[#F5E4C7]"
        >
          Your account is ready. Log in below to continue.
        </p>
      )}

      <form onSubmit={handleSubmit} noValidate className="flex flex-col">
        <label
          htmlFor="login-identifier"
          className="text-[13px] font-medium uppercase tracking-[0.12em] text-[#F5E4C7]/80"
        >
          Email or username
        </label>
        <input
          id="login-identifier"
          name="identifier"
          type="text"
          autoComplete="username"
          autoCapitalize="none"
          spellCheck={false}
          placeholder="you@example.com or username"
          value={identifier}
          onChange={(event) => setIdentifier(event.target.value)}
          disabled={submitting}
          className="checkout-input mt-2"
          aria-invalid={Boolean(error) || undefined}
        />

        <div className="mt-5 flex items-center justify-between gap-3">
          <label
            htmlFor="login-password"
            className="text-[13px] font-medium uppercase tracking-[0.12em] text-[#F5E4C7]/80"
          >
            Password
          </label>
        </div>
        <div className="relative mt-2">
          <input
            id="login-password"
            name="password"
            type={showPassword ? "text" : "password"}
            autoComplete="current-password"
            placeholder="Enter your password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            disabled={submitting}
            className="checkout-input pr-[52px]"
            aria-invalid={Boolean(error) || undefined}
          />
          <button
            type="button"
            onClick={() => setShowPassword((visible) => !visible)}
            aria-label={showPassword ? "Hide password" : "Show password"}
            className="absolute right-3 top-1/2 inline-flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-[8px] text-[#adacaa] transition-colors hover:text-[#F5E4C7] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F5E4C7]"
          >
            {showPassword ? (
              <EyeOff className="h-[18px] w-[18px]" strokeWidth={1.8} aria-hidden="true" />
            ) : (
              <Eye className="h-[18px] w-[18px]" strokeWidth={1.8} aria-hidden="true" />
            )}
          </button>
        </div>

        {error && (
          <p
            role="alert"
            className="mt-4 rounded-[10px] border border-[#B3261E]/60 bg-[#B3261E]/15 px-4 py-3 text-[14px] leading-[1.45] text-[#ffd4cf]"
          >
            {error}
          </p>
        )}

        <button
          type="submit"
          disabled={submitting}
          className="mt-7 inline-flex h-[58px] w-full items-center justify-center gap-2 rounded-[10px] bg-[#F5E4C7] px-6 text-[18px] font-semibold tracking-[0.01em] text-[#100B06] transition-[filter,transform] duration-150 hover:brightness-95 active:scale-[0.99] disabled:cursor-wait disabled:opacity-70 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#F5E4C7] motion-reduce:transition-none"
        >
          {submitting && (
            <LoaderCircle className="h-[18px] w-[18px] animate-spin" aria-hidden="true" />
          )}
          {submitting ? "Logging in..." : "Login"}
        </button>
      </form>
    </AuthShell>
  );
}
