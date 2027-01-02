"use client";


import { useEffect, useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { CheckCircle2, Eye, EyeOff, LoaderCircle } from "lucide-react";
import { AuthShell } from "@/components/auth-shell";
import { INDIAN_PHONE_PREFIX, normalizeSignupPhone } from "@/lib/phone-utils";

const USERNAME_PATTERN = /^[A-Za-z0-9._]+$/;
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

type FieldErrors = {
  username?: string;
  phone?: string;
  email?: string;
  password?: string;
};

export function SignupForm() {
  const router = useRouter();
  const [username, setUsername] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [created, setCreated] = useState(false);
  const redirectTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (redirectTimer.current) clearTimeout(redirectTimer.current);
    };
  }, []);

  const validate = (): FieldErrors => {
    const next: FieldErrors = {};
    const name = username.trim();
    const mail = email.trim();
    const phoneDigits = normalizeSignupPhone(phone);

    if (!name) next.username = "Enter a username.";
    else if (name.length < 3 || name.length > 30) {
      next.username = "Username must be 3-30 characters.";
    } else if (!USERNAME_PATTERN.test(name)) {
      next.username = "Use only letters, numbers, dots, or underscores.";
    }

    if (!phoneDigits) {
      next.phone = "Enter your 10-digit phone number.";
    }

    if (!mail) next.email = "Enter your email address.";
    else if (!EMAIL_PATTERN.test(mail)) next.email = "Enter a valid email address.";

    if (!password) next.password = "Enter a password.";
    else if (password.length < 8) next.password = "Use at least 8 characters.";

    return next;
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setFormError(null);

    const validation = validate();
    setErrors(validation);
    if (Object.keys(validation).length > 0) return;

    const display = username.trim();
    const mail = email.trim();
    const phoneDigits = normalizeSignupPhone(phone);
    if (!phoneDigits) return;

    setSubmitting(true);
    try {
      const response = await fetch("/api/signup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          username: display,
          phone: phoneDigits,
          email: mail,
          password,
        }),
      });
      const data = (await response.json().catch(() => null)) as
        | {
            error?: string;
            field?: keyof FieldErrors;
            user?: { id?: string };
          }
        | null;

      if (!response.ok || !data?.user?.id) {
        const message =
          data?.error || "Could not create your account right now. Please try again.";
        const field = data?.field;
        if (
          field === "username" ||
          field === "phone" ||
          field === "email" ||
          field === "password"
        ) {
          setErrors((current) => ({ ...current, [field]: message }));
        } else {
          setFormError(message);
        }
        return;
      }

      setCreated(true);
      redirectTimer.current = setTimeout(() => {
        router.push(`/login?registered=1&username=${encodeURIComponent(display)}`);
      }, 1400);
    } catch {
      setFormError("Could not create your account right now. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthShell
      title={created ? "You're in." : "Create your account."}
      subtitle={
        created
          ? "Your Bucks Sauce account has been saved."
          : "One account for checkout, wholesale forms, and everything else on the site."
      }
      footer={
        <>
          Already have an account?{" "}
          <Link
            href="/login"
            className="font-medium text-[#F5E4C7] underline decoration-[#F5E4C7]/40 underline-offset-4 transition-colors hover:decoration-[#F5E4C7] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#F5E4C7]"
          >
            Login
          </Link>
        </>
      }
    >
      {created ? (
        <div
          role="status"
          aria-live="polite"
          className="flex flex-col items-center rounded-[12px] border border-[#F5E4C7]/30 bg-[#F5E4C7]/10 px-5 py-8 text-center"
        >
          <CheckCircle2
            className="h-10 w-10 text-[#F5E4C7]"
            strokeWidth={1.7}
            aria-hidden="true"
          />
          <p className="mt-4 text-[20px] font-medium leading-[1.4] text-[#F5E4C7]">
            account is created. please login
          </p>
          <p className="mt-2 text-[14px] leading-[1.5] text-[#adacaa]">
            Opening the login page...
          </p>
        </div>
      ) : (
        <form onSubmit={handleSubmit} noValidate className="flex flex-col">
          <label
            htmlFor="signup-username"
            className="text-[13px] font-medium uppercase tracking-[0.12em] text-[#F5E4C7]/80"
          >
            Username
          </label>
          <input
            id="signup-username"
            name="username"
            type="text"
            autoComplete="username"
            autoCapitalize="none"
            spellCheck={false}
            placeholder="e.g. saucefan"
            value={username}
            onChange={(event) => setUsername(event.target.value)}
            disabled={submitting}
            className="checkout-input mt-2"
            aria-invalid={Boolean(errors.username) || undefined}
            aria-describedby={errors.username ? "signup-username-error" : undefined}
          />
          {errors.username && (
            <p id="signup-username-error" className="mt-2 text-[13px] text-[#ffb4ab]">
              {errors.username}
            </p>
          )}

          <label
            htmlFor="signup-phone"
            className="mt-5 text-[13px] font-medium uppercase tracking-[0.12em] text-[#F5E4C7]/80"
          >
            Phone number
          </label>
          <div
            className={`mt-2 flex h-[60px] w-full items-stretch overflow-hidden rounded-[10px] border bg-transparent transition-colors ${
              errors.phone
                ? "border-[#B3261E] focus-within:border-[#B3261E]"
                : "border-[#403932] hover:border-[#5b5148] focus-within:border-[#F5E4C7]"
            }`}
          >
            <span className="flex select-none items-center border-r border-[#403932] px-4 text-[18px] leading-none text-[#F5E4C7]">
              {INDIAN_PHONE_PREFIX}
            </span>
            <input
              id="signup-phone"
              name="phone"
              type="tel"
              inputMode="numeric"
              autoComplete="tel-national"
              placeholder="10-digit number"
              value={phone}
              onChange={(event) =>
                setPhone(event.target.value.replace(/\D/g, "").slice(0, 10))
              }
              disabled={submitting}
              style={{ fontFamily: "inherit" }}
              className="h-full min-w-0 flex-1 bg-transparent px-4 text-[18px] leading-none text-white outline-none placeholder:text-[#adacaa] disabled:cursor-not-allowed disabled:opacity-70"
              aria-invalid={Boolean(errors.phone) || undefined}
              aria-describedby={errors.phone ? "signup-phone-error" : undefined}
            />
          </div>
          {errors.phone && (
            <p id="signup-phone-error" className="mt-2 text-[13px] text-[#ffb4ab]">
              {errors.phone}
            </p>
          )}

          <label
            htmlFor="signup-email"
            className="mt-5 text-[13px] font-medium uppercase tracking-[0.12em] text-[#F5E4C7]/80"
          >
            Email
          </label>
          <input
            id="signup-email"
            name="email"
            type="email"
            autoComplete="email"
            autoCapitalize="none"
            spellCheck={false}
            placeholder="you@example.com"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            disabled={submitting}
            className="checkout-input mt-2"
            aria-invalid={Boolean(errors.email) || undefined}
            aria-describedby={errors.email ? "signup-email-error" : undefined}
          />
          {errors.email && (
            <p id="signup-email-error" className="mt-2 text-[13px] text-[#ffb4ab]">
              {errors.email}
            </p>
          )}

          <label
            htmlFor="signup-password"
            className="mt-5 text-[13px] font-medium uppercase tracking-[0.12em] text-[#F5E4C7]/80"
          >
            Password
          </label>
          <div className="relative mt-2">
            <input
              id="signup-password"
              name="password"
              type={showPassword ? "text" : "password"}
              autoComplete="new-password"
              placeholder="At least 8 characters"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              disabled={submitting}
              className="checkout-input pr-[52px]"
              aria-invalid={Boolean(errors.password) || undefined}
              aria-describedby={errors.password ? "signup-password-error" : undefined}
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
          {errors.password && (
            <p id="signup-password-error" className="mt-2 text-[13px] text-[#ffb4ab]">
              {errors.password}
            </p>
          )}

          {formError && (
            <p
              role="alert"
              className="mt-4 rounded-[10px] border border-[#B3261E]/60 bg-[#B3261E]/15 px-4 py-3 text-[14px] leading-[1.45] text-[#ffd4cf]"
            >
              {formError}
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
            {submitting ? "Creating account..." : "Submit"}
          </button>
        </form>
      )}
    </AuthShell>
  );
}
