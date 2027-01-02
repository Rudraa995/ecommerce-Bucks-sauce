"use client";


import { useEffect, useRef, useState, type ClipboardEvent, type FormEvent, type KeyboardEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Eye, EyeOff, LoaderCircle } from "lucide-react";
import { AuthShell } from "@/components/auth-shell";
import { useAuth } from "@/components/auth-provider";
import { authClient } from "@/lib/auth-client";
import {
  parseEmailLoginIdentifier,
  parsePhoneLoginIdentifier,
} from "@/lib/phone-utils";

type LoginFormProps = {
  nextPath: string;
  initialIdentifier?: string;
  registered?: boolean;
};

const EMPTY_OTP = ["", "", "", "", "", ""];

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
  const { refreshSession } = useAuth();
  const [identifier, setIdentifier] = useState(initialIdentifier);
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [verifying, setVerifying] = useState(false);
  const [resending, setResending] = useState(false);
  const [challengeToken, setChallengeToken] = useState<string | null>(null);
  const [otp, setOtp] = useState<string[]>(EMPTY_OTP);
  const [secondsLeft, setSecondsLeft] = useState(0);
  const [resendAt, setResendAt] = useState<number | null>(null);
  const [resendRemaining, setResendRemaining] = useState(3);
  const [loginSuccessOpen, setLoginSuccessOpen] = useState(false);
  const otpRefs = useRef<Array<HTMLInputElement | null>>([]);

  const phoneNumber = parsePhoneLoginIdentifier(identifier);
  const isPhone = phoneNumber !== null;
  const emailAddress = isPhone ? null : parseEmailLoginIdentifier(identifier);
  const isEmail = emailAddress !== null;
  const needsVerificationCode = isPhone || isEmail;
  const verificationActive = challengeToken !== null;
  const otpComplete = otp.every((digit) => /^\d$/.test(digit));

  useEffect(() => {
    if (!verificationActive) return;
    const frame = requestAnimationFrame(() => {
      otpRefs.current[0]?.focus();
    });
    return () => cancelAnimationFrame(frame);
  }, [verificationActive]);

  useEffect(() => {
    if (!challengeToken || resendAt === null) return;
    const update = () => {
      const remaining = Math.max(0, Math.ceil((resendAt - Date.now()) / 1000));
      setSecondsLeft(remaining);
      if (remaining <= 0) setResendAt(null);
    };
    update();
    const timer = setInterval(update, 250);
    return () => clearInterval(timer);
  }, [challengeToken, resendAt]);

  const resetVerification = () => {
    setChallengeToken(null);
    setOtp(EMPTY_OTP);
    setSecondsLeft(0);
    setResendAt(null);
    setResendRemaining(3);
    setVerifying(false);
    setResending(false);
    setNotice(null);
    setError(null);
  };

  const handleIdentifierChange = (value: string) => {
    setIdentifier(value);
    if (challengeToken || otp.some(Boolean)) {
      resetVerification();
    } else {
      setError(null);
      setNotice(null);
    }
  };

  const handlePasswordChange = (value: string) => {
    setPassword(value);
    if (challengeToken || otp.some(Boolean)) {
      resetVerification();
    } else {
      setError(null);
      setNotice(null);
    }
  };

  const handleOtpChange = (index: number, rawValue: string) => {
    const digits = rawValue.replace(/\D/g, "");
    if (!digits) {
      setOtp((prev) => {
        const next = [...prev];
        next[index] = "";
        return next;
      });
      return;
    }
    const slice = digits.slice(0, 6 - index).split("");
    setOtp((prev) => {
      const next = [...prev];
      slice.forEach((digit, offset) => {
        next[index + offset] = digit;
      });
      return next;
    });
    const nextIndex = Math.min(index + slice.length, 5);
    otpRefs.current[nextIndex]?.focus();
  };

  const handleOtpKeyDown = (index: number, event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "Backspace") {
      event.preventDefault();
      if (otp[index]) {
        setOtp((prev) => {
          const next = [...prev];
          next[index] = "";
          return next;
        });
        return;
      }
      if (index > 0) {
        setOtp((prev) => {
          const next = [...prev];
          next[index - 1] = "";
          return next;
        });
        otpRefs.current[index - 1]?.focus();
      }
      return;
    }
    if (event.key === "ArrowLeft" && index > 0) {
      event.preventDefault();
      otpRefs.current[index - 1]?.focus();
    }
    if (event.key === "ArrowRight" && index < 5) {
      event.preventDefault();
      otpRefs.current[index + 1]?.focus();
    }
  };

  const handleOtpPaste = (index: number, event: ClipboardEvent<HTMLInputElement>) => {
    const digits = event.clipboardData
      .getData("text")
      .replace(/\D/g, "")
      .slice(0, 6 - index);
    if (!digits) return;
    event.preventDefault();
    setOtp((prev) => {
      const next = [...prev];
      digits.split("").forEach((digit, offset) => {
        next[index + offset] = digit;
      });
      return next;
    });
    const nextIndex = Math.min(index + digits.length, 5);
    otpRefs.current[nextIndex]?.focus();
  };

  const handleVerify = async () => {
    if (!challengeToken || verifying) return;
    setError(null);
    setNotice(null);
    const code = otp.join("");
    if (!/^\d{6}$/.test(code)) {
      setError("Enter the 6-digit verification code.");
      return;
    }

    setVerifying(true);
    try {
      const response = await fetch("/api/phone-login/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ challengeToken, password, code }),
      });
      const data = (await response.json().catch(() => null)) as
        | { error?: string; code?: string }
        | null;

      if (!response.ok) {
        setError(
          data?.error || "Could not verify that code right now. Please try again.",
        );
        if (data?.code === "CHALLENGE_EXPIRED") {
          setChallengeToken(null);
          setOtp(EMPTY_OTP);
          setResendAt(null);
          setSecondsLeft(0);
        } else if (data?.code === "OTP_EXPIRED") {
          setResendAt(null);
          setSecondsLeft(0);
        }
        return;
      }

      await refreshSession();
      setLoginSuccessOpen(true);
      window.setTimeout(() => {
        router.replace(nextPath);
        router.refresh();
      }, 1200);
    } catch {
      setError("Could not verify that code right now. Please try again.");
    } finally {
      setVerifying(false);
    }
  };

  const handleResend = async () => {
    if (!challengeToken || resending) return;
    setError(null);
    setNotice(null);
    setResending(true);
    try {
      const response = await fetch("/api/phone-login/resend", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ challengeToken }),
      });
      const data = (await response.json().catch(() => null)) as
        | {
            error?: string;
            code?: string;
            expiresInSeconds?: number;
            resendAfterSeconds?: number;
            resendRemaining?: number;
            retryAfterSeconds?: number;
          }
        | null;

      if (!response.ok) {
        setError(
          data?.error || "Could not resend a verification code right now. Please try again.",
        );
        if (data?.code === "CHALLENGE_EXPIRED") {
          setChallengeToken(null);
          setOtp(EMPTY_OTP);
          setResendAt(null);
          setSecondsLeft(0);
        } else if (
          data?.code === "RESEND_COOLDOWN" &&
          typeof data.retryAfterSeconds === "number"
        ) {
          const wait = Math.max(1, data.retryAfterSeconds);
          setSecondsLeft(wait);
          setResendAt(Date.now() + wait * 1000);
        }
        return;
      }

      const wait =
        typeof data?.resendAfterSeconds === "number" ? data.resendAfterSeconds : 45;
      setOtp(EMPTY_OTP);
      setSecondsLeft(wait);
      setResendAt(Date.now() + wait * 1000);
      if (typeof data?.resendRemaining === "number") {
        setResendRemaining(data.resendRemaining);
      }
      setNotice("A new verification code has been sent.");
      requestAnimationFrame(() => otpRefs.current[0]?.focus());
    } catch {
      setError("Could not resend a verification code right now. Please try again.");
    } finally {
      setResending(false);
    }
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (challengeToken) {
      if (!otpComplete) {
        setError("Enter the 6-digit verification code.");
        return;
      }
      await handleVerify();
      return;
    }

    setError(null);
    setNotice(null);

    const login = identifier.trim();
    if (!login || !password) {
      setError(
        isPhone
          ? "Enter your phone number and password."
          : isEmail
            ? "Enter your email and password."
            : "Enter your email, username, or phone and password.",
      );
      return;
    }

    setSubmitting(true);
    try {
      if (phoneNumber || emailAddress) {
        const response = await fetch("/api/phone-login/request", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(
            phoneNumber ? { phoneNumber, password } : { email: emailAddress, password },
          ),
        });
        const data = (await response.json().catch(() => null)) as
          | {
              error?: string;
              challengeToken?: string;
              resendAfterSeconds?: number;
              resendRemaining?: number;
            }
          | null;

        if (!response.ok) {
          setError(
            data?.error ||
              (isEmail ? "Invalid email or password" : "Invalid phone number or password"),
          );
          return;
        }
        if (typeof data?.challengeToken !== "string") {
          setError("Could not send a verification code right now. Please try again.");
          return;
        }

        const wait =
          typeof data.resendAfterSeconds === "number" ? data.resendAfterSeconds : 45;
        setChallengeToken(data.challengeToken);
        setOtp(EMPTY_OTP);
        setSecondsLeft(wait);
        setResendAt(Date.now() + wait * 1000);
        setResendRemaining(
          typeof data.resendRemaining === "number" ? data.resendRemaining : 3,
        );
        setNotice(null);
        return;
      }

      const result = isEmail
        ? await authClient.signIn.email({
            email: emailAddress ?? login,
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
          Email, username or phone
        </label>
        <input
          id="login-identifier"
          name="identifier"
          type="text"
          autoComplete="username"
          autoCapitalize="none"
          spellCheck={false}
          placeholder="you@example.com, username, or phone"
          value={identifier}
          onChange={(event) => handleIdentifierChange(event.target.value)}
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
            onChange={(event) => handlePasswordChange(event.target.value)}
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
          disabled={submitting || verificationActive}
          className="mt-7 inline-flex h-[58px] w-full items-center justify-center gap-2 rounded-[10px] bg-[#F5E4C7] px-6 text-[18px] font-semibold tracking-[0.01em] text-[#100B06] transition-[filter,transform] duration-150 hover:brightness-95 active:scale-[0.99] disabled:cursor-wait disabled:opacity-70 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#F5E4C7] motion-reduce:transition-none"
        >
          {(submitting || verifying) && (
            <LoaderCircle className="h-[18px] w-[18px] animate-spin" aria-hidden="true" />
          )}
          {submitting
            ? needsVerificationCode
              ? "Sending code..."
              : "Logging in..."
            : needsVerificationCode
              ? "Send verification code"
              : "Login"}
        </button>

        {verificationActive && (
          <div className="mt-5 rounded-[12px] border border-[#403932] bg-[#100B06]/50 p-4 sm:p-5">
            <p className="text-[13px] font-medium uppercase tracking-[0.12em] text-[#F5E4C7]/80">
              Enter verification code
            </p>
            <p className="mt-1 text-[13px] leading-[1.5] text-[#adacaa]">
              We sent a 6-digit code to your registered phone and email.
            </p>

            <div className="mt-3 grid grid-cols-6 gap-1.5 sm:gap-2">
              {otp.map((digit, index) => (
                <input
                  key={index}
                  ref={(element) => {
                    otpRefs.current[index] = element;
                  }}
                  type="text"
                  inputMode="numeric"
                  pattern="[0-9]*"
                  maxLength={1}
                  autoComplete={index === 0 ? "one-time-code" : "off"}
                  aria-label={`Verification code digit ${index + 1}`}
                  value={digit}
                  onChange={(event) => handleOtpChange(index, event.target.value)}
                  onKeyDown={(event) => handleOtpKeyDown(index, event)}
                  onPaste={(event) => handleOtpPaste(index, event)}
                  onFocus={(event) => event.currentTarget.select()}
                  disabled={verifying}
                  className="h-[54px] w-full min-w-0 rounded-[10px] border border-[#403932] bg-transparent px-0 text-center text-[22px] font-semibold leading-none text-white outline-none transition-colors hover:border-[#5b5148] focus:border-[#F5E4C7] disabled:cursor-wait disabled:opacity-70"
                />
              ))}
            </div>

            <div className="mt-3 flex items-center justify-between gap-3">
              <p className="text-[13px] leading-[1.5] text-[#adacaa]" role="status">
                {secondsLeft > 0
                  ? `Code expires in ${secondsLeft}s`
                  : "Code expired."}
              </p>
              {secondsLeft === 0 && resendRemaining > 0 && (
                <button
                  type="button"
                  onClick={handleResend}
                  disabled={resending}
                  className="text-[14px] font-medium text-[#F5E4C7] underline decoration-[#F5E4C7]/40 underline-offset-4 transition-colors hover:decoration-[#F5E4C7] disabled:cursor-wait disabled:opacity-60 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#F5E4C7]"
                >
                  {resending ? "Sending..." : "Resend code"}
                </button>
              )}
            </div>

            {notice && (
              <p
                role="status"
                className="mt-3 rounded-[10px] border border-[#F5E4C7]/30 bg-[#F5E4C7]/10 px-3 py-2 text-[13px] leading-[1.45] text-[#F5E4C7]"
              >
                {notice}
              </p>
            )}

            <button
              type="button"
              onClick={handleVerify}
              disabled={!otpComplete || verifying}
              className="mt-4 inline-flex h-[52px] w-full items-center justify-center gap-2 rounded-[10px] bg-[#F5E4C7] px-6 text-[17px] font-semibold tracking-[0.01em] text-[#100B06] transition-[filter,transform] duration-150 hover:brightness-95 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#F5E4C7] motion-reduce:transition-none"
            >
              {verifying && (
                <LoaderCircle className="h-[18px] w-[18px] animate-spin" aria-hidden="true" />
              )}
              {verifying ? "Verifying..." : "Verify"}
            </button>

            {secondsLeft === 0 && resendRemaining <= 0 && (
              <p className="mt-3 text-[13px] leading-[1.5] text-[#adacaa]">
                Resend limit reached. Please log in again.
              </p>
            )}
          </div>
        )}
      </form>

      {loginSuccessOpen && (
        <div
          role="status"
          aria-live="polite"
          className="fixed inset-0 z-[80] flex items-center justify-center bg-[#100B06]/70 px-4"
        >
          <div className="rounded-[12px] border border-[#F5E4C7]/40 bg-[#15100A] px-6 py-4 text-center shadow-[0_24px_60px_rgba(0,0,0,0.55)]">
            <p className="font-body text-[16px] font-semibold text-[#F5E4C7]">
              Successfully login
            </p>
          </div>
        </div>
      )}
    </AuthShell>
  );
}
