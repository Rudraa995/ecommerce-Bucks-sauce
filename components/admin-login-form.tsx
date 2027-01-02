"use client";

import { faCircleExclamation, faArrowRight, faCircleCheck, faEye, faEyeSlash, faKey, faSpinner, faLock, faUser } from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { loginAdmin } from "@/lib/admin-auth";
import { cn } from "@/lib/utils";

type FieldErrors = {
  username?: string;
  password?: string;
};

export function AdminLoginForm() {
  const router = useRouter();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [remember, setRemember] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [forgotNotice, setForgotNotice] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [signedIn, setSignedIn] = useState(false);

  const busy = submitting || signedIn;

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (busy) return;

    setFormError(null);
    setForgotNotice(null);

    const nextErrors: FieldErrors = {};
    const trimmedUsername = username.trim();
    if (!trimmedUsername) nextErrors.username = "Enter your username.";
    if (!password) nextErrors.password = "Enter your password.";

    if (nextErrors.username || nextErrors.password) {
      setFieldErrors(nextErrors);
      return;
    }

    setFieldErrors({});
    setSubmitting(true);

    try {
      const result = await loginAdmin({
        username: trimmedUsername,
        password,
        remember,
      });

      if (!result.ok) {
        setSubmitting(false);
        setFormError(result.error);
        return;
      }

      setSubmitting(false);
      setSignedIn(true);
      window.setTimeout(() => {
        router.replace("/admin/dashboard");
      }, 600);
    } catch {
      setSubmitting(false);
      setFormError("Could not sign you in right now. Please try again.");
    }
  };

  const handleForgotPassword = () => {
    setFormError(null);
    setForgotNotice(
      "Password recovery will be available in a future version. Please contact the site administrator for access.",
    );
  };

  return (
    <form onSubmit={handleSubmit} noValidate className="flex flex-col">
      {formError && (
        <div
          role="alert"
          id="admin-login-error"
          className="mb-5 flex items-start gap-3 rounded-[10px] border border-[#B3261E]/60 bg-[#B3261E]/12 px-4 py-3 text-[14px] leading-[1.45] text-[#f4b3ae]"
        >
          <FontAwesomeIcon icon={faCircleExclamation}
            aria-hidden="true"
            className="mt-0.5 h-[18px] w-[18px] shrink-0 text-[#e05248]"
          />
          <span>{formError}</span>
        </div>
      )}

      {signedIn && (
        <div
          role="status"
          aria-live="polite"
          className="mb-5 flex items-start gap-3 rounded-[10px] border border-[#2F6B3A]/70 bg-[#2F6B3A]/15 px-4 py-3 text-[14px] leading-[1.45] text-[#b9dfbf]"
        >
          <FontAwesomeIcon icon={faCircleCheck}
            aria-hidden="true"
            className="mt-0.5 h-[18px] w-[18px] shrink-0 text-[#74bc7f]"
          />
          <span>Authenticated. Opening your admin dashboard…</span>
        </div>
      )}

      {forgotNotice && (
        <div
          role="status"
          aria-live="polite"
          className="mb-5 flex items-start gap-3 rounded-[10px] border border-[#E3A018]/50 bg-[#E3A018]/10 px-4 py-3 text-[14px] leading-[1.45] text-[#f0d9a8]"
        >
          <FontAwesomeIcon icon={faKey}
            aria-hidden="true"
            className="mt-0.5 h-[18px] w-[18px] shrink-0 text-[#E3A018]"
          />
          <span>{forgotNotice}</span>
        </div>
      )}

      <div>
        <label
          htmlFor="admin-username"
          className="mb-2 block text-[13px] font-medium tracking-[0.01em] text-[#d9c7ab]"
        >
          Username
        </label>
        <div className="relative">
          <FontAwesomeIcon icon={faUser}
            aria-hidden="true"
            className="pointer-events-none absolute left-4 top-1/2 h-[18px] w-[18px] -translate-y-1/2 text-[#8f8374]"
          />
          <input
            id="admin-username"
            name="username"
            type="text"
            autoComplete="username"
            autoCapitalize="none"
            spellCheck={false}
            placeholder="Enter your username"
            value={username}
            disabled={busy}
            onChange={(event) => {
              setUsername(event.target.value);
              if (fieldErrors.username) {
                setFieldErrors((prev) => ({ ...prev, username: undefined }));
              }
              if (formError) setFormError(null);
            }}
            aria-invalid={Boolean(fieldErrors.username)}
            aria-describedby={
              fieldErrors.username ? "admin-username-error" : undefined
            }
            className={cn(
              "admin-input",
              fieldErrors.username && "admin-input--invalid",
            )}
          />
        </div>
        {fieldErrors.username && (
          <p
            id="admin-username-error"
            className="mt-1.5 text-[13px] leading-[1.4] text-[#f08a7f]"
          >
            {fieldErrors.username}
          </p>
        )}
      </div>

      <div className="mt-4">
        <label
          htmlFor="admin-password"
          className="mb-2 block text-[13px] font-medium tracking-[0.01em] text-[#d9c7ab]"
        >
          Password
        </label>
        <div className="relative">
          <FontAwesomeIcon icon={faLock}
            aria-hidden="true"
            className="pointer-events-none absolute left-4 top-1/2 h-[18px] w-[18px] -translate-y-1/2 text-[#8f8374]"
          />
          <input
            id="admin-password"
            name="password"
            type={showPassword ? "text" : "password"}
            autoComplete="current-password"
            placeholder="Enter your password"
            value={password}
            disabled={busy}
            onChange={(event) => {
              setPassword(event.target.value);
              if (fieldErrors.password) {
                setFieldErrors((prev) => ({ ...prev, password: undefined }));
              }
              if (formError) setFormError(null);
            }}
            aria-invalid={Boolean(fieldErrors.password)}
            aria-describedby={
              fieldErrors.password ? "admin-password-error" : undefined
            }
            className={cn(
              "admin-input admin-input--password",
              fieldErrors.password && "admin-input--invalid",
            )}
          />
          <button
            type="button"
            onClick={() => setShowPassword((visible) => !visible)}
            aria-label={showPassword ? "Hide password" : "Show password"}
            aria-pressed={showPassword}
            disabled={busy}
            className="admin-password-toggle"
          >
            {showPassword ? (
              <FontAwesomeIcon icon={faEyeSlash} aria-hidden="true" className="h-[18px] w-[18px]" />
            ) : (
              <FontAwesomeIcon icon={faEye} aria-hidden="true" className="h-[18px] w-[18px]" />
            )}
          </button>
        </div>
        {fieldErrors.password && (
          <p
            id="admin-password-error"
            className="mt-1.5 text-[13px] leading-[1.4] text-[#f08a7f]"
          >
            {fieldErrors.password}
          </p>
        )}
      </div>

      <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
        <label className="inline-flex cursor-pointer select-none items-center gap-2.5 text-[14px] text-[#d9c7ab]">
          <input
            type="checkbox"
            name="remember"
            checked={remember}
            disabled={busy}
            onChange={(event) => setRemember(event.target.checked)}
            className="admin-checkbox"
          />
          <span>Remember me</span>
        </label>
        <button
          type="button"
          onClick={handleForgotPassword}
          disabled={busy}
          className="admin-link text-[14px] font-medium"
        >
          Forgot password?
        </button>
      </div>

      <button type="submit" disabled={busy} className="admin-btn-primary mt-6">
        {signedIn ? (
          <>
            <FontAwesomeIcon icon={faCircleCheck} aria-hidden="true" className="h-[19px] w-[19px]" />
            <span>Signed in</span>
          </>
        ) : submitting ? (
          <>
            <FontAwesomeIcon icon={faSpinner}
              aria-hidden="true"
              className="h-[19px] w-[19px] animate-spin"
            />
            <span>Checking credentials…</span>
          </>
        ) : (
          <>
            <span>Sign in to admin</span>
            <FontAwesomeIcon icon={faArrowRight}
              aria-hidden="true"
              className="h-[18px] w-[18px]"
            />
          </>
        )}
      </button>

      <p className="mt-4 text-center text-[12.5px] leading-[1.5] text-[#8b7f70]">
        Demo build · Frontend-only admin access
      </p>
    </form>
  );
}
