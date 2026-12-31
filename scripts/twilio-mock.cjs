// Test-only Twilio mock preloaded with `node --require ./scripts/twilio-mock.cjs`.
// It replaces the `twilio` module so integration tests can exercise the real
// server routes without live Twilio credentials or SMS/email delivery.
const fs = require("node:fs");
const crypto = require("node:crypto");

const stateFile = process.env.TWILIO_MOCK_STATE_FILE;

function readState() {
  if (!stateFile) return { verifications: {}, calls: [] };
  try {
    return JSON.parse(fs.readFileSync(stateFile, "utf8"));
  } catch {
    return { verifications: {}, calls: [] };
  }
}

function writeState(state) {
  if (!stateFile) return;
  fs.writeFileSync(stateFile, JSON.stringify(state, null, 2));
}

function mockTwilio(accountSid, authToken) {
  return {
    verify: {
      v2: {
        services(serviceSid) {
          return {
            verifications: {
              async create({ to, channel }) {
                const state = readState();
                state.calls = state.calls || [];
                state.calls.push({
                  serviceSid,
                  accountSid,
                  authToken,
                  method: "verifications.create",
                  to,
                  channel,
                });

                if (state.failSendNext) {
                  state.failSendNext = false;
                  writeState(state);
                  const error = new Error("Twilio mock send failure");
                  error.code = 20003;
                  error.status = 401;
                  throw error;
                }

                const code = String(crypto.randomInt(0, 1000000)).padStart(6, "0");
                const key = `${serviceSid}:${to}`;
                state.verifications = state.verifications || {};
                state.verifications[key] = {
                  to,
                  channel,
                  code,
                  createdAt: new Date().toISOString(),
                };
                writeState(state);
                return { sid: "VEmock", status: "pending" };
              },
            },
            verificationChecks: {
              async create({ to, code }) {
                const state = readState();
                state.calls = state.calls || [];
                state.calls.push({
                  serviceSid,
                  accountSid,
                  authToken,
                  method: "verificationChecks.create",
                  to,
                  code,
                });
                const key = `${serviceSid}:${to}`;
                const entry = state.verifications?.[key];
                if (!entry) {
                  writeState(state);
                  const error = new Error("The requested resource was not found");
                  error.code = 20404;
                  error.status = 404;
                  throw error;
                }
                if (entry.code === code) {
                  delete state.verifications[key];
                  writeState(state);
                  return { status: "approved" };
                }
                writeState(state);
                return { status: "pending" };
              },
            },
          };
        },
      },
    },
  };
}

if (process.env.TWILIO_MOCK_STATE_FILE) {
  const twilioPath = require.resolve("twilio");
  require.cache[twilioPath] = {
    id: twilioPath,
    filename: twilioPath,
    loaded: true,
    children: [],
    paths: [],
    exports: mockTwilio,
  };
}
