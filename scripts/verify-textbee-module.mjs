// Unit smoke test for the server-only TextBee sender.
// Uses an injected fake fetch so no live network calls or API key are needed.
import assert from "node:assert/strict";

const { TextBeeError, redactCode, sendLoginCode } = await import("../lib/textbee.ts");

const phone = "+919876543210";
const code = "123456";
const apiKey = "test-textbee-key";
const endpoint = "https://api.textbee.dev/api/v1/gateway/send-sms";

let passed = 0;
let failed = 0;

async function check(name, fn) {
  try {
    await fn();
    passed++;
    console.log(`PASS ${name}`);
  } catch (error) {
    failed++;
    console.log(`FAIL ${name} :: ${error?.message ?? error}`);
  }
}

await check("sends the exact TextBee payload and API key header", async () => {
  const requests = [];
  const fakeFetch = async (input, init) => {
    requests.push({ input, init });
    return new Response(JSON.stringify({ ok: true }), {
      status: 200,
      headers: { "content-type": "application/json" },
    });
  };

  await sendLoginCode(phone, code, { fetchImpl: fakeFetch, apiKey });

  assert.equal(requests.length, 1);
  const request = requests[0];
  assert.equal(request.input, endpoint);
  assert.equal(request.init.method, "POST");

  const headers = request.init.headers;
  const headerEntries =
    headers instanceof Headers ? Object.fromEntries(headers.entries()) : headers;
  assert.equal(headerEntries["content-type"], "application/json");
  assert.equal(headerEntries["x-api-key"], apiKey);

  assert.deepEqual(JSON.parse(request.init.body), {
    recipients: [phone],
    message: "Your login code is 123456. It expires in 45 seconds.",
  });
});

await check("missing API key fails clearly", async () => {
  const fakeFetch = async () => {
    throw new Error("fetch should not be called");
  };
  await assert.rejects(
    () => sendLoginCode(phone, code, { fetchImpl: fakeFetch, apiKey: "" }),
    (error) => {
      assert.ok(error instanceof TextBeeError);
      assert.equal(error.status, undefined);
      assert.match(error.message, /TEXTBEE_API_KEY/i);
      return true;
    },
  );
});

await check("non-2xx failure logs a redacted error and throws", async () => {
  const originalError = console.error;
  const logged = [];
  console.error = (...args) => logged.push(args.join(" "));

  try {
    const fakeFetch = async () =>
      new Response(JSON.stringify({ error: "rejected" }), {
        status: 401,
        headers: { "content-type": "application/json" },
      });

    await assert.rejects(
      () => sendLoginCode(phone, code, { fetchImpl: fakeFetch, apiKey }),
      (error) => {
        assert.ok(error instanceof TextBeeError);
        assert.equal(error.status, 401);
        return true;
      },
    );

    const logText = logged.join("\n");
    assert.ok(logText.includes("401"), logText);
    assert.ok(!logText.includes(code), logText);
  } finally {
    console.error = originalError;
  }
});

await check("redacts the code from arbitrary provider error text", async () => {
  assert.equal(redactCode("bad key for code 123456", code), "bad key for code [redacted]");
});

console.log(`\n${passed} passed, ${failed} failed`);
process.exit(failed > 0 ? 1 : 0);
