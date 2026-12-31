import twilio from "twilio";

export type VerifyChannel = "sms" | "email";

export type TwilioVerifyClient = {
  verify: {
    v2: {
      services(serviceSid: string): {
        verifications: {
          create(params: {
            to: string;
            channel: VerifyChannel;
          }): Promise<{ status?: string; sid?: string }>;
        };
        verificationChecks: {
          create(params: {
            to: string;
            code: string;
          }): Promise<{ status?: string }>;
        };
      };
    };
  };
};

export type TwilioVerifyDeps = {
  client: TwilioVerifyClient;
  serviceSid: string;
};

export class TwilioVerifyError extends Error {
  code?: string | number;
  status?: number;

  constructor(
    message: string,
    options?: { code?: string | number; status?: number },
  ) {
    super(message);
    this.name = "TwilioVerifyError";
    this.code = options?.code;
    this.status = options?.status;
  }
}

function readTwilioError(error: unknown): {
  code?: string | number;
  status?: number;
  message: string;
} {
  if (!error || typeof error !== "object") {
    return { message: String(error) };
  }
  const value = error as {
    code?: string | number;
    status?: number;
    statusCode?: number;
    message?: string;
  };
  return {
    code: value.code,
    status: value.status ?? value.statusCode,
    message: value.message || "Unknown Twilio Verify error",
  };
}

function logAndWrapTwilioError(error: unknown): TwilioVerifyError {
  const parsed = readTwilioError(error);
  const statusText = parsed.status ? ` (HTTP ${parsed.status})` : "";
  console.error(
    `Twilio Verify error${parsed.code ? ` ${parsed.code}` : ""}: ${parsed.message}${statusText}`,
  );
  return new TwilioVerifyError(parsed.message, {
    code: parsed.code,
    status: parsed.status,
  });
}

let cachedClient: TwilioVerifyClient | null = null;
let cachedClientKey = "";

export function getTwilioVerifyDeps(): TwilioVerifyDeps {
  const accountSid = process.env.TWILIO_ACCOUNT_SID?.trim();
  const authToken = process.env.TWILIO_AUTH_TOKEN?.trim();
  const serviceSid = process.env.TWILIO_VERIFY_SERVICE_SID?.trim();

  if (!accountSid || !authToken || !serviceSid) {
    const message =
      "Twilio Verify is not configured. Set TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN, and TWILIO_VERIFY_SERVICE_SID in .env.local.";
    console.error("Twilio Verify error CONFIG_MISSING:", message);
    throw new TwilioVerifyError(message, { code: "CONFIG_MISSING" });
  }

  const clientKey = `${accountSid}:${authToken}`;
  if (!cachedClient || cachedClientKey !== clientKey) {
    cachedClient = twilio(accountSid, authToken) as unknown as TwilioVerifyClient;
    cachedClientKey = clientKey;
  }

  return { client: cachedClient, serviceSid };
}

export async function sendVerification(
  to: string,
  channel: VerifyChannel,
  deps: TwilioVerifyDeps = getTwilioVerifyDeps(),
): Promise<void> {
  try {
    await deps.client.verify.v2
      .services(deps.serviceSid)
      .verifications.create({ to, channel });
  } catch (error) {
    throw logAndWrapTwilioError(error);
  }
}

export async function checkVerification(
  to: string,
  code: string,
  deps: TwilioVerifyDeps = getTwilioVerifyDeps(),
): Promise<boolean> {
  try {
    const result = await deps.client.verify.v2
      .services(deps.serviceSid)
      .verificationChecks.create({ to, code });
    return result.status === "approved";
  } catch (error) {
    const parsed = readTwilioError(error);
    // Twilio removes a verification after approval, expiry, or max attempts;
    // a subsequent check returns 404. Treat it as an invalid/expired code.
    if (parsed.status === 404 || parsed.code === 20404) {
      return false;
    }
    throw logAndWrapTwilioError(error);
  }
}
