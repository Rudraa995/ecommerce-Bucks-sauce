"use client";


import { useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { useRequireAuth } from "@/components/auth-provider";
import { SiteFooter } from "@/components/site-footer";

const BG = "#110B07";
const CREAM = "#F5E3C6";
const MUTED = "#857A66";

const RAYS = Array.from({ length: 48 }, (_, i) => {
  const angle = (i * 360) / 48;
  const rad = (angle * Math.PI) / 180;
  const variant = i % 3;
  let r2 = 340;
  let dashed = false;
  if (variant === 1) r2 = 260; // short
  if (variant === 2) dashed = true; // dashed
  const r1 = 215;
  const cx = 340;
  const cy = 340;
  return {
    x1: Math.round((cx + r1 * Math.cos(rad)) * 1000) / 1000,
    y1: Math.round((cy + r1 * Math.sin(rad)) * 1000) / 1000,
    x2: Math.round((cx + r2 * Math.cos(rad)) * 1000) / 1000,
    y2: Math.round((cy + r2 * Math.sin(rad)) * 1000) / 1000,
    dashed,
  };
});

export function ContactPage() {

  const reducedMotion = useReducedMotion();
  const requireAuth = useRequireAuth();
  const [submitted, setSubmitted] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [errors, setErrors] = useState<{ name?: string; email?: string; message?: string }>({});
  const [form, setForm] = useState({ name: "", email: "", message: "" });

  const validate = () => {
    const e: typeof errors = {};
    if (!form.name.trim()) e.name = "Required";
    if (!form.email.trim()) e.email = "Required";
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) e.email = "Invalid email";
    if (!form.message.trim()) e.message = "Required";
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
        body: JSON.stringify({ type: "contact", name: form.name.trim(), email: form.email.trim(), message: form.message.trim() }),
      });
      if (!res.ok) {
        const data = (await res.json().catch(() => ({}))) as { error?: string };
        throw new Error(data.error || "Could not send message.");
      }
      setSubmitted(true);
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : "Could not send message.");
    } finally {
      setSubmitting(false);
    }
  };

  const fieldStyle: React.CSSProperties = {
    height: "101px",
    paddingLeft: "40px",
    border: "1px dashed rgba(245,227,198,0.2)",
    borderRadius: "12px",
    backgroundColor: "transparent",
    color: CREAM,
    fontSize: "26px",
    fontFamily: "var(--font-inter-tight), Inter Tight, sans-serif",
    fontWeight: 400,
    letterSpacing: "-0.02em",
    outline: "none",
    width: "100%",
    boxSizing: "border-box",
  };

  return (
    <div
      style={{
        backgroundColor: BG,
        color: CREAM,
        ["--font-heading" as any]: "var(--font-bebas)",
        
        overflowX: "hidden",
      }}
    >
      <style>{`
        .contact-rays-spin { animation: contact-rays-spin 60s linear infinite; transform-origin: center; will-change: transform; }
        @keyframes contact-rays-spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
        @media (prefers-reduced-motion: reduce) { .contact-rays-spin { animation: none; } }
        .contact-field::placeholder { color: #857A66; }
        @media (max-width: 767px) {
          .contact-circle svg { width: 280px !important; height: 280px !important; }
          .contact-address, .contact-email { font-size: 22px !important; }
          .contact-field { height: 64px !important; font-size: 16px !important; }
          .contact-textarea { height: 180px !important; font-size: 16px !important; }
          .contact-form-wrap { padding: 0 16px !important; }
        }
      `}</style>

      {/* Hero */}
      <section
        aria-label="Contact"
        style={{ textAlign: "center", position: "relative", paddingTop: "0px" }}
      >
        <motion.h1
          initial={reducedMotion ? false : "hidden"}
          animate={reducedMotion ? false : "show"}
          variants={{
            hidden: {},
            show: { transition: { staggerChildren: 0.06 } },
          }}
          style={{
            margin: "calc(222px - (clamp(96px, 16vw, 300px) / 2)) auto 0",
            textAlign: "center",
            fontSize: "clamp(96px, 16vw, 300px)",
            lineHeight: 1,
            fontWeight: 700,
            textTransform: "uppercase",
            color: CREAM,
            fontFamily: "var(--font-oswald), Oswald, sans-serif",
            position: "relative",
            zIndex: 1,
          }}
        >
          <span style={{ position: "relative", zIndex: 2, display: "inline-block" }}>
            {Array.from("CONTACT").map((char, i) => (
              <motion.span
                key={i}
                variants={{
                  hidden: { opacity: 0, y: 60 },
                  show: { opacity: 1, y: 0, transition: { duration: 0.6, ease: [0.22, 1, 0.36, 1] } },
                }}
                style={{ display: "inline-block" }}
              >
                {char}
              </motion.span>
            ))}
          </span>
          <span
            className="contact-circle"
            aria-hidden="true"
            style={{
              position: "absolute",
              top: "50%",
              left: "50%",
              transform: "translate(-50%, -50%)",
              zIndex: 0,
              pointerEvents: "none",
            }}
          >
            <svg
              viewBox="0 0 680 680"
              width="480"
              height="480"
              style={{ display: "block" }}
            >
              <g className="contact-rays-spin">
                {RAYS.map((r, i) => (
                  <line
                    key={i}
                    x1={r.x1}
                    y1={r.y1}
                    x2={r.x2}
                    y2={r.y2}
                    stroke="rgba(245,227,198,0.15)"
                    strokeWidth="2.5"
                    strokeLinecap="round"
                    strokeDasharray={r.dashed ? "6 6" : undefined}
                  />
                ))}
              </g>
            </svg>
          </span>
        </motion.h1>

        <p
          className="contact-address"
          style={{
            marginTop: "16px",
            fontFamily: "var(--font-inter-tight), Inter Tight, sans-serif",
            fontWeight: 400,
            fontSize: "36px",
            letterSpacing: "-0.02em",
            color: CREAM,
          }}
        >
          newtown, PA 18940
        </p>

        <a
          href="mailto:hello@buckssauce.com"
          className="contact-email"
          style={{
            display: "inline-block",
            marginTop: "8px",
            fontFamily: "var(--font-oswald), Oswald, sans-serif",
            fontWeight: 700,
            fontSize: "32px",
            textTransform: "uppercase",
            color: "transparent",
            WebkitTextStroke: "1.5px " + CREAM,
            textDecoration: "none",
            position: "relative",
          }}
        >
          hello@buckssauce.com
          <svg
            aria-hidden="true"
            viewBox="0 0 400 16"
            style={{
              position: "absolute",
              left: 0,
              bottom: "-6px",
              width: "100%",
              height: "12px",
              overflow: "visible",
            }}
          >
            <path
              d="M 2 8 Q 100 2 200 9 T 398 7"
              fill="none"
              stroke={CREAM}
              strokeWidth="1.5"
              strokeLinecap="round"
            />
          </svg>
        </a>
      </section>

      {/* Form */}
      <div
        className="contact-form-wrap"
        style={{
          width: "calc(100% - 32px)",
          maxWidth: "900px",
          margin: "0 auto",
          marginTop: "110px",
          paddingBottom: "160px",
        }}
      >
        {submitted ? (
          <p
            style={{
              textAlign: "center",
              color: CREAM,
              fontFamily: "var(--font-inter-tight), Inter Tight, sans-serif",
              fontWeight: 400,
              fontSize: "26px",
              letterSpacing: "-0.02em",
            }}
          >
            Message sent! We&apos;ll be in touch.
          </p>
        ) : (
          <form
            onSubmit={onSubmit}
            style={{ display: "flex", flexDirection: "column", gap: "14px" }}
          >
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "1fr 1fr",
                gap: "14px",
              }}
              className="contact-row1"
            >
              <div>
                <input
                  type="text"
                  placeholder="Name"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  className="contact-field"
                  style={fieldStyle}
                />
                {errors.name && (
                  <span style={{ color: CREAM, fontSize: "14px", opacity: 0.7 }}>{errors.name}</span>
                )}
              </div>
              <div>
                <input
                  type="email"
                  placeholder="Email"
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  className="contact-field"
                  style={fieldStyle}
                />
                {errors.email && (
                  <span style={{ color: CREAM, fontSize: "14px", opacity: 0.7 }}>{errors.email}</span>
                )}
              </div>
            </div>

            <div>
              <textarea
                placeholder="Message"
                value={form.message}
                onChange={(e) => setForm({ ...form, message: e.target.value })}
                className="contact-textarea contact-field"
                style={{
                  ...fieldStyle,
                  height: "300px",
                  resize: "vertical",
                  paddingTop: "24px",
                }}
              />
              {errors.message && (
                <span style={{ color: CREAM, fontSize: "14px", opacity: 0.7 }}>{errors.message}</span>
              )}
            </div>

            {submitError && (
              <span style={{ color: CREAM, fontSize: "14px", opacity: 0.7 }}>{submitError}</span>
            )}
            <button
              type="submit"
              disabled={submitting}
              style={{
                width: "100%",
                height: "100px",
                backgroundColor: CREAM,
                color: BG,
                border: "none",
                borderRadius: "12px",
                fontFamily: "var(--font-oswald), Oswald, sans-serif",
                fontWeight: 700,
                fontSize: "34px",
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
        )}
      </div>

      <style>{`
        @media (max-width: 767px) {
          .contact-row1 { grid-template-columns: 1fr !important; }
          .contact-field { height: 64px !important; font-size: 16px !important; }
          .contact-textarea { height: 180px !important; font-size: 16px !important; }
        }
      `}</style>
      <SiteFooter />
    </div>
  );
}
