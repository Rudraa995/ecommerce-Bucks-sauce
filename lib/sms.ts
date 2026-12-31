/**
 * Send a login verification code by SMS.
 *
 * This is the only SMS entry point in the app. In development (or when
 * SMS_PROVIDER=console) the code is printed to the server terminal and never
 * returned to the browser. Twilio credentials are read from the environment
 * (put them in .env.local).
 */
export async function sendSms(phone: string, code: string): Promise<void> {
  const provider = (
    process.env.SMS_PROVIDER ||
    (process.env.NODE_ENV !== "production" ? "console" : "")
  ).toLowerCase();

  if (provider === "console" || process.env.SMS_DEV_PRINT === "true") {
    console.log(`[sms:dev] ${phone} verification code: ${code}`);
    if (provider !== "twilio") return;
  }

  if (provider === "twilio") {
    const accountSid = process.env.TWILIO_ACCOUNT_SID;
    const authToken = process.env.TWILIO_AUTH_TOKEN;
    const fromNumber = process.env.TWILIO_FROM_NUMBER;
    const messagingServiceSid = process.env.TWILIO_MESSAGING_SERVICE_SID;

    if (!accountSid || !authToken || (!fromNumber && !messagingServiceSid)) {
      throw new Error(
        "SMS is not configured. Set SMS_PROVIDER=twilio and the TWILIO_* keys in .env.local, or use SMS_PROVIDER=console locally.",
      );
    }

    const body = new URLSearchParams({
      To: phone,
      Body: `Your Bucks Sauce verification code is ${code}. It expires in 45 seconds. Do not share it.`,
    });
    if (messagingServiceSid) body.set("MessagingServiceSid", messagingServiceSid);
    else if (fromNumber) body.set("From", fromNumber);

    const response = await fetch(
      `https://api.twilio.com/2010-04-01/Accounts/${encodeURIComponent(accountSid)}/Messages.json`,
      {
        method: "POST",
        headers: {
          Authorization: `Basic ${Buffer.from(`${accountSid}:${authToken}`).toString("base64")}`,
          "Content-Type": "application/x-www-form-urlencoded",
        },
        body,
        cache: "no-store",
      },
    );

    if (!response.ok) {
      const detail = await response.text().catch(() => "");
      throw new Error(
        `SMS provider rejected the request (${response.status}): ${detail.slice(0, 200)}`,
      );
    }
    return;
  }

  throw new Error(
    `Unsupported SMS_PROVIDER "${provider}". Use "console" for local development or "twilio" for live SMS.`,
  );
}
