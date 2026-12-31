// Test-only nodemailer mock. Preload with:
//   node --require ./scripts/email-mock.cjs node_modules/next/dist/bin/next start -p 3000
const fs = require("node:fs");

const stateFile = process.env.EMAIL_MOCK_STATE_FILE;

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

const fakeNodemailer = {
  createTransport() {
    return {
      async sendMail(options) {
        const state = readState();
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
          writeState(state);
          const error = new Error("mock email send failure");
          error.code = "EMOCK";
          throw error;
        }

        const text = String(options.text || options.html || "");
        const match = text.match(/(\d{6})/);
        const code = match ? match[1] : null;
        console.log("EMAIL MOCK DEBUG text=", JSON.stringify(text), "match=", JSON.stringify(match));
        state.messages[options.to] = {
          code,
          text: options.text,
          html: options.html,
          createdAt: new Date().toISOString(),
        };

        writeState(state);
        return { messageId: "mock-email-id" };
      },
    };
  },
};

if (stateFile) {
  const nodemailerPath = require.resolve("nodemailer");
  require.cache[nodemailerPath] = {
    id: nodemailerPath,
    filename: nodemailerPath,
    loaded: true,
    children: [],
    paths: [],
    exports: fakeNodemailer,
  };
}
