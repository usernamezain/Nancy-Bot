const path = require("path");
const alld = require(path.join(__dirname, "../../../../../plugins/downloader/alld/index.js"));

// Mock sock object
const mockSock = {
  sendMessage: async (jid, content, options) => {
    console.log(`[MockSock.sendMessage] to: ${jid}`, JSON.stringify(content, null, 2));
    return { key: { id: "mock-msg-id" } };
  }
};

// Mock message object
const mockM = {
  chatId: "123456@s.whatsapp.net",
  raw: {
    key: {
      remoteJid: "123456@s.whatsapp.net",
      id: "mock-msg-id"
    }
  }
};

const mockConfig = {
  BOT_NAME: "Nancy"
};

// Intercept console.error to print full errors if they occur
const originalConsoleError = console.error;
console.error = function(message, err) {
  originalConsoleError("[INTERCEPTED ERROR]", message, err);
  if (err && err.stack) {
    originalConsoleError(err.stack);
  } else if (message && message.stack) {
    originalConsoleError(message.stack);
  }
};

async function test(url) {
  console.log(`\n========================================`);
  console.log(`TESTING URL: ${url}`);
  console.log(`========================================`);
  try {
    await alld.execute(mockSock, mockM, [url], mockConfig);
  } catch (error) {
    console.error("Outer Catch:", error);
  }
}

async function run() {
  await test("https://www.instagram.com/reel/DZDNUGMscCI/?igsh=MThnYzhtYnN2dnEzdg==");
  await test("https://snapchat.com/t/eDVTYVsx");
}

run();
