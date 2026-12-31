// Test-only global fetch mock for TextBee. Preload with:
//   node --require ./scripts/textbee-mock.cjs node_modules/next/dist/bin/next start -p 3000
// It intercepts only the TextBee SMS endpoint and leaves all other fetches untouched.
const fs = require("node:fs");

const stateFile = process.env.TEXTBEE_MOCK_STATE_FILE;
const endpoint = "https://api.textbee.dev/api/v1/gateway/send-sms";

function readState() {
  if (!stateFile) return { messages: {}, calls: [], failNext: false };
  try {
    return JSON.parse(fs.readFileSync(stateFile, "utf8"));
  } catch {
    return { messages: {}, calls: [], failNext: false };
  }
}

function writeState(state) {
  if (!stateFile) return;
  fs.writeFileSync(stateFile, JSON.stringify(state, null, 2));
}

function getHeaders(init) {
  const headers = {};
  const rawHeaders = init?.headers;
  if (!rawHeaders) return headers;
  const normalized = new Headers(rawHeaders);
  for (const [key, value] of normalized.entries()) {
    headers[key.toLowerCase()] = value;
  }
  return headers;
}

const originalFetch = globalThis.fetch;
globalThis.fetch = async (input, init) => {
  const url =
    typeof input === "string"
      ? input
      : input instanceof URL
        ? input.href
        : input?.url;

  if (url !== endpoint) {
    return originalFetch(input, init);
  }

  const state = readState();
  state.calls = state.calls || [];
  state.messages = state.messages || {};

  const headers = getHeaders(init);
  const bodyText = typeof init?.body === "string" ? init.body : "";
  let body = {};
  try {
    body = bodyText ? JSON.parse(bodyText) : {};
  } catch {
    body = {};
  }

  state.calls.push({
    url,
    headers,
    body,
    method: init?.method || "GET",
  });

  if (state.failNext) {
    state.failNext = false;
    writeState(state);
    return new Response(JSON.stringify({ error: "mock send failure" }), {
      status: 401,
      headers: { "content-type": "application/json" },
    });
  }

  const recipients = Array.isArray(body.recipients) ? body.recipients : [];
  const message = typeof body.message === "string" ? body.message : "";
  const match = message.match(/Your login code is (\d{6})\. It expires in 45 seconds\./);
  const code = match ? match[1] : null;

  for (const recipient of recipients) {
    state.messages[recipient] = {
      code,
      message,
      createdAt: new Date().toISOString(),
    };
  }

  writeState(state);

  return new Response(JSON.stringify({ success: true }), {
    status: 200,
    headers: { "content-type": "application/json" },
  });
};
