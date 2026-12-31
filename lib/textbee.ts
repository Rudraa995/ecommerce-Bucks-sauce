const TEXTBEE_ENDPOINT = "https://api.textbee.dev/api/v1/gateway/send-sms";

export class TextBeeError extends Error {
  status?: number;

  constructor(message: string, status?: number) {
    super(message);
    this.name = "TextBeeError";
    this.status = status;
  }
}

export function redactCode(text: string, code: string): string {
  if (!text) return "";
  const escapedCode = code.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return text
    .replace(new RegExp(escapedCode, "g"), "[redacted]")
    .replace(/\b\d{6}\b/g, "[redacted]");
}

export type TextBeeDeps = {
  fetchImpl?: typeof fetch;
  apiKey?: string;
};

export async function sendLoginCode(
  phone: string,
  code: string,
  deps: TextBeeDeps = {},
): Promise<void> {
  const fetchImpl = deps.fetchImpl ?? fetch;
  const apiKey = deps.apiKey ?? process.env.TEXTBEE_API_KEY?.trim();

  if (!apiKey) {
    const message = "TextBee is not configured. Set TEXTBEE_API_KEY in .env.local.";
    console.error("TextBee error CONFIG_MISSING:", message);
    throw new TextBeeError(message);
  }

  try {
    const response = await fetchImpl(TEXTBEE_ENDPOINT, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "x-api-key": apiKey,
      },
      body: JSON.stringify({
        recipients: [phone],
        message: `Your login code is ${code}. It expires in 45 seconds.`,
      }),
      cache: "no-store",
    });

    if (!response.ok) {
      const detail = await response.text().catch(() => "");
      const safeDetail = redactCode(detail, code);
      console.error(`TextBee send failed (HTTP ${response.status}): ${safeDetail}`);
      throw new TextBeeError(
        `TextBee send failed (HTTP ${response.status})`,
        response.status,
      );
    }
  } catch (error) {
    if (error instanceof TextBeeError) throw error;

    const message = error instanceof Error ? error.message : String(error);
    const safeMessage = redactCode(message, code);
    console.error(`TextBee request failed: ${safeMessage}`);
    throw new TextBeeError(`TextBee request failed: ${safeMessage}`);
  }
}
