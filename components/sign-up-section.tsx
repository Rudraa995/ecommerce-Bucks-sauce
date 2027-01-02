"use client";


import { useState } from "react";
import Image from "next/image";
import { motion, useReducedMotion } from "framer-motion";
import { useRequireAuth } from "@/components/auth-provider";

const CREAM = "#F5E3C6";
const BG = "#110B07";
const MUTED = "#857A66";

const HOW = ["Instagram", "Google", "Friend", "Event", "Other"];

export function SignUpSection() {
  const reduced = useReducedMotion();
  const requireAuth = useRequireAuth();
  const [submitted, setSubmitted] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [errors, setErrors] = useState<{ name?: string; email?: string; business?: string; phone?: string }>({});
  const [form, setForm] = useState({
    name: "",
    email: "",
    phone: "",
    business: "",
    how: "",
    message: "",
  });

  const validate = () => {
    const e: typeof errors = {};
    if (!form.name.trim()) e.name = "Required";
    if (!form.email.trim()) e.email = "Required";
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) e.email = "Invalid email";
    if (!form.business.trim()) e.business = "Required";
    if (form.phone.trim() && !/^\+?[0-9]{10,13}$/.test(form.phone.trim().replace(/\s+/g, ""))) e.phone = "Invalid phone";
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const onSubmit = async (ev: React.FormEvent) => {
    ev.preventDefault();
    if (!(await requireAuth())) return;
    if (!validate()) return;
    setSubmitting(true);
    setSubmitError(null);
    try {
      const res = await fetch("/api/enquiries", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type: "wholesale",
          businessName: form.business.trim(),
          contactPerson: form.name.trim(),
          email: form.email.trim(),
          phone: form.phone.trim(),
          expectedQuantity: form.how.trim(),
          message: form.message.trim() || "Wholesale enquiry",
          how: form.how.trim(),
        }),
      });
      if (!res.ok) {
        const data = (await res.json().catch(() => ({}))) as { error?: string };
        throw new Error(data.error || "Could not send enquiry.");
      }
      setSubmitted(true);
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : "Could not send enquiry.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section
      aria-label="Sign up today"
      className="w-full"
      style={{ backgroundColor: BG, paddingBottom: "120px", ["--font-heading" as any]: "var(--font-bebas)" }}
    >
      <div className="relative mx-auto" style={{ width: "100%", padding: "0 13px", boxSizing: "border-box" }}>
        <div
          className="relative"
          style={{ width: "100%", height: "820px", borderRadius: "12px", overflow: "hidden" }}
        >
          <Image
            src="/images/processed/signup-bg.png"
            alt=""
            fill
            sizes="100vw"
            style={{ objectFit: "cover", borderRadius: "12px" }}
          />

          <div style={{ position: "absolute", top: "60px", left: 0, width: "100%", zIndex: 20 }}>
            <svg viewBox="0 0 1500 420" className="mx-auto block w-[78%] overflow-visible">
              <path id="signup-arc" d="M 30 360 Q 750 90 1470 360" fill="none" />
              <text
                fill="#F5E3C6"
                fontSize="230"
                fontWeight="700"
                textAnchor="middle"
                style={{ fontFamily: "var(--font-heading)" }}
              >
                <textPath href="#signup-arc" startOffset="50%" textLength="1400" lengthAdjust="spacingAndGlyphs">
                  SIGN UP TODAY
                </textPath>
              </text>
            </svg>
          </div>
        </div>

        <motion.div
          initial={reduced ? false : { opacity: 0, y: 60 }}
          whileInView={reduced ? undefined : { opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
          className="signup-card-mobile"
          style={{
            maxWidth: "500px",
            width: "100%",
            margin: "0 auto",
            marginTop: "-460px",
            backgroundColor: BG,
            border: "1px solid " + CREAM,
            borderRadius: "12px",
            padding: "32px 20px",
            position: "relative",
            zIndex: 10,
            boxSizing: "border-box",
          }}
        >
          {submitted ? (
            <p
              className="text-center"
              style={{
                color: CREAM,
                fontFamily: "var(--font-inter-tight), Inter Tight, sans-serif",
                fontWeight: 400,
                fontSize: "24px",
                lineHeight: 1.6,
                letterSpacing: "-0.02em",
              }}
            >
              Message sent! We&apos;ll be in touch.
            </p>
          ) : (
            <>
              <p
                className="text-center"
                style={{
                  color: CREAM,
                  fontFamily: "var(--font-inter-tight), Inter Tight, sans-serif",
                  fontWeight: 400,
                  fontSize: "24px",
                  lineHeight: 1.6,
                  letterSpacing: "-0.02em",
                  marginBottom: "16px",
                }}
              >
                Fill out the form and we&apos;ll set you up with wholesale access.
              </p>

              <form onSubmit={onSubmit} style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
                <Field placeholder="Name" value={form.name} onChange={(v) => setForm({ ...form, name: v })} error={errors.name} />
                <Field placeholder="Email" value={form.email} onChange={(v) => setForm({ ...form, email: v })} error={errors.email} type="email" />
                <Field placeholder="Phone" value={form.phone} onChange={(v) => setForm({ ...form, phone: v })} error={errors.phone} />
                <Field placeholder="Business Name" value={form.business} onChange={(v) => setForm({ ...form, business: v })} error={errors.business} />

                <div className="relative">
                  <select
                    value={form.how}
                    onChange={(e) => setForm({ ...form, how: e.target.value })}
                    className="signup-select appearance-none"
                    style={{ ...fieldStyle, color: form.how ? CREAM : MUTED }}
                  >
                    <option value="" disabled style={{ color: MUTED }}>
                      How did you hear about us?
                    </option>
                    {HOW.map((h) => (
                      <option key={h} value={h}>
                        {h}
                      </option>
                    ))}
                  </select>
                  <span
                    className="pointer-events-none absolute"
                    style={{ right: "24px", top: "50%", transform: "translateY(-50%)", color: CREAM }}
                  >
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
                      <path d="M6 9l6 6 6-6" stroke={CREAM} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  </span>
                </div>

                <textarea
                  placeholder="Message"
                  value={form.message}
                  onChange={(e) => setForm({ ...form, message: e.target.value })}
                  style={{ ...fieldStyle, height: "140px", resize: "vertical", paddingTop: "16px" }}
                />

                <button
                  type="submit"
                  style={{
                    width: "100%",
                    height: "60px",
                    backgroundColor: CREAM,
                    color: BG,
                    border: "none",
                    borderRadius: "12px",
                    fontFamily: "var(--font-heading)",
                    fontWeight: 700,
                    fontSize: "30px",
                    textTransform: "uppercase",
                    cursor: "pointer",
                    transition: "transform 0.2s ease",
                  }}
                  onMouseEnter={(e) => (e.currentTarget.style.transform = "scale(1.02)")}
                  onMouseLeave={(e) => (e.currentTarget.style.transform = "scale(1)")}
                >
                  SUBMIT
                </button>
              </form>
            </>
          )}
        </motion.div>
      </div>

      <style>{`
        @media (max-width: 767px) {
          .signup-card-mobile { width: calc(100% - 32px) !important; }
        }
        .signup-field::placeholder { color: #857A66; }
        select.signup-select { color: #857A66; }
        select.signup-select:valid { color: #F5E3C6; }
      `}</style>
    </section>
  );
}

const fieldStyle: React.CSSProperties = {
  height: "64px",
  paddingLeft: "24px",
  border: "1px dashed rgba(245,227,198,0.2)",
  borderRadius: "12px",
  backgroundColor: "transparent",
  color: CREAM,
  fontSize: "22px",
  fontFamily: "var(--font-inter-tight), Inter Tight, sans-serif",
  fontWeight: 400,
  letterSpacing: "-0.02em",
  outline: "none",
  width: "100%",
  boxSizing: "border-box",
};

function Field({ placeholder, value, onChange, error, type = "text" }: { placeholder: string; value: string; onChange: (v: string) => void; error?: string; type?: string }) {
  const [focused, setFocused] = useState(false);
  const [hovered, setHovered] = useState(false);
  return (
    <div>
      <input
        type={type}
        placeholder={placeholder}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        onMouseEnter={() => setHovered(true)}
        onMouseLeave={() => setHovered(false)}
        className="signup-field"
        style={{ ...fieldStyle, backgroundColor: focused || hovered ? "#1B150F" : "transparent" }}
      />
      {error && (<span style={{ color: CREAM, fontSize: "14px", opacity: 0.7 }}>{error}</span>)}
    </div>
  );
}
