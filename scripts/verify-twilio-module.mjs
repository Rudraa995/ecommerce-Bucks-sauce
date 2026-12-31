// Unit smoke test for the server-only Twilio Verify wrapper.
// Uses an injected fake Twilio client so no live credentials or network calls
// are needed.
import assert from "node:assert/strict";

const {
  TwilioVerifyError,
  sendVerification,
  checkVerification,
} = await import("../lib/twilio-verify.ts");

const serviceSid = "VA00000000000000000000000000000000";
const calls = [];

function makeFakeClient({ createResult, checkResult, createError, checkError } = {}) {
  const service = {
    verifications: {
      async create(params) {
        calls.push({ method: "verifications.create", params });
        if (createError) throw createError;
        return createResult ?? { sid: "VE123", status: "pending" };
      },
    },
    verificationChecks: {
      async create(params) {
        calls.push({ method: "verificationChecks.create", params });
        if (checkError) throw checkError;
        return checkResult ?? { status: "approved" };
      },
    },
  };
  return {
    verify: {
      v2: {
        services(sid) {
          calls.push({ method: "services", sid });
          return service;
        },
      },
    },
  };
}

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

await check("SMS create uses sms channel and E.164 target", async () => {
  calls.length = 0;
  const fake = makeFakeClient();
  await sendVerification("+919876543210", "sms", {
    client: fake,
    serviceSid,
  });
  assert.deepEqual(calls, [
    { method: "services", sid: serviceSid },
    {
      method: "verifications.create",
      params: { to: "+919876543210", channel: "sms" },
    },
  ]);
});

await check("email create uses email channel and target", async () => {
  calls.length = 0;
  const fake = makeFakeClient();
  await sendVerification("user@example.com", "email", {
    client: fake,
    serviceSid,
  });
  assert.deepEqual(calls, [
    { method: "services", sid: serviceSid },
    {
      method: "verifications.create",
      params: { to: "user@example.com", channel: "email" },
    },
  ]);
});

await check("check returns true only for approved status", async () => {
  const approved = makeFakeClient({ checkResult: { status: "approved" } });
  assert.equal(
    await checkVerification("+919876543210", "123456", {
      client: approved,
      serviceSid,
    }),
    true,
  );

  const pending = makeFakeClient({ checkResult: { status: "pending" } });
  assert.equal(
    await checkVerification("+919876543210", "000000", {
      client: pending,
      serviceSid,
    }),
    false,
  );
});

await check("check returns false for Twilio 404 expired verification", async () => {
  const notFound = Object.assign(new Error("Not found"), {
    status: 404,
    code: 20404,
  });
  const fake = makeFakeClient({ checkError: notFound });
  assert.equal(
    await checkVerification("+919876543210", "123456", {
      client: fake,
      serviceSid,
    }),
    false,
  );
});

await check("send failures rethrow TwilioVerifyError and log Twilio code", async () => {
  const originalError = console.error;
  const logged = [];
  console.error = (...args) => logged.push(args.join(" "));
  try {
    const twilioError = Object.assign(new Error("Invalid credentials"), {
      status: 401,
      code: 20003,
    });
    const fake = makeFakeClient({ createError: twilioError });
    await assert.rejects(
      () =>
        sendVerification("+919876543210", "sms", {
          client: fake,
          serviceSid,
        }),
      (error) => {
        assert.ok(error instanceof TwilioVerifyError);
        assert.equal(error.code, 20003);
        assert.equal(error.status, 401);
        return true;
      },
    );
    assert.ok(
      logged.some((line) => line.includes("20003")),
      `expected logged error to include 20003, got: ${JSON.stringify(logged)}`,
    );
  } finally {
    console.error = originalError;
  }
});

await check("non-404 check failures throw TwilioVerifyError", async () => {
  const twilioError = Object.assign(new Error("Unauthorized"), {
    status: 401,
    code: 20003,
  });
  const fake = makeFakeClient({ checkError: twilioError });
  await assert.rejects(
    () =>
      checkVerification("user@example.com", "123456", {
        client: fake,
        serviceSid,
      }),
    (error) => {
      assert.ok(error instanceof TwilioVerifyError);
      assert.equal(error.code, 20003);
      return true;
    },
  );
});

console.log(`\n${passed} passed, ${failed} failed`);
process.exit(failed > 0 ? 1 : 0);
