import nodemailer from "nodemailer";

export class EmailError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "EmailError";
  }
}

export type EmailDeps = {
  transporter?: {
    sendMail: (options: {
      from: string;
      to: string;
      subject: string;
      text: string;
      html: string;
    }) => Promise<unknown>;
  };
};

function redactCode(text: string, code: string): string {
  if (!text) return "";
  const escapedCode = code.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return text
    .replace(new RegExp(escapedCode, "g"), "[redacted]")
    .replace(/\b\d{6}\b/g, "[redacted]");
}

function createMockTransporter() {
  const stateFile = process.env.EMAIL_MOCK_STATE_FILE?.trim();
  if (!stateFile) return null;

  return {
    async sendMail(options: {
      from: string;
      to: string;
      subject: string;
      text: string;
      html: string;
    }) {
      const fs = await import("node:fs");
      let state: { messages?: Record<string, unknown>; calls?: unknown[]; failNext?: boolean } = {
        messages: {},
        calls: [],
        failNext: false,
      };
      try {
        state = JSON.parse(fs.readFileSync(stateFile, "utf8"));
      } catch {
        state = { messages: {}, calls: [], failNext: false };
      }
      state.calls = state.calls || [];
      state.messages = state.messages || {};

      state.calls.push({
        from: options.from,
        to: options.to,
        subject: options.subject,
        text: options.text,
        html: options.html,
      });

      if (state.failNext) {
        state.failNext = false;
        fs.writeFileSync(stateFile, JSON.stringify(state, null, 2));
        const error = new Error("mock email send failure");
        throw error;
      }

      const match = String(options.text || "").match(
        /Your login code is (\d{6})\. It expires in 45 seconds\./,
      );
      const code = match ? match[1] : null;
      state.messages[options.to] = {
        code,
        text: options.text,
        html: options.html,
        createdAt: new Date().toISOString(),
      };

      fs.writeFileSync(stateFile, JSON.stringify(state, null, 2));
      return { messageId: "mock-email-id" };
    },
  };
}

function createTransporter() {
  const mockTransporter = createMockTransporter();
  if (mockTransporter) return mockTransporter;

  const gmailUser = process.env.GMAIL_USER?.trim();
  const gmailPassword = process.env.GMAIL_APP_PASSWORD?.replace(/\s+/g, "");

  if (gmailUser && gmailPassword) {
    return nodemailer.createTransport({
      service: "gmail",
      auth: {
        user: gmailUser,
        pass: gmailPassword,
      },
    });
  }

  const host = process.env.SMTP_HOST?.trim();
  const port = Number(process.env.SMTP_PORT || "587");
  const user = process.env.SMTP_USER?.trim();
  const pass = process.env.SMTP_PASS?.replace(/\s+/g, "");

  if (host && user && pass) {
    return nodemailer.createTransport({
      host,
      port,
      secure: port === 465,
      auth: { user, pass },
    });
  }

  const message =
    "Email is not configured. Set GMAIL_USER and GMAIL_APP_PASSWORD, or SMTP_HOST/SMTP_PORT/SMTP_USER/SMTP_PASS in .env.local.";
  console.error("Email error CONFIG_MISSING:", message);
  throw new EmailError(message);
}

export async function sendLoginCodeEmail(
  email: string,
  code: string,
  deps: EmailDeps = {},
): Promise<void> {
  const transporter = deps.transporter ?? createTransporter();
  const from = (process.env.EMAIL_FROM || process.env.GMAIL_USER || process.env.SMTP_USER)?.trim();

  if (!from) {
    const message = "Email sender is not configured. Set EMAIL_FROM or GMAIL_USER in .env.local.";
    console.error("Email error CONFIG_MISSING:", message);
    throw new EmailError(message);
  }

  try {
    await transporter.sendMail({
      from,
      to: email,
      subject: "Your Bucks Sauce login code",
      text: `Your login code is ${code}. It expires in 45 seconds.`,
      html: `<p>Your login code is <strong>${code}</strong>. It expires in 45 seconds.</p>`,
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    const safeMessage = redactCode(message, code);
    console.error(`Email send failed: ${safeMessage}`);
    throw new EmailError(`Email send failed: ${safeMessage}`);
  }
}
