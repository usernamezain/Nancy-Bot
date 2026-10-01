const path = require("path");
const websnap = require(path.join(__dirname, "../../../../../plugins/search/websnap/index.js"));

const mockSock = {
  sendMessage: async (jid, content, options) => {
    console.log(`\n[MockSock.sendMessage] to: ${jid}`);
    if (content.text) {
      console.log(`- Text Message: "${content.text}"`);
    } else if (content.edit) {
      console.log(`- Edit Message content:`, JSON.stringify(content));
    } else if (content.delete) {
      console.log(`- Delete Message:`, JSON.stringify(content));
    } else if (content.react) {
      console.log(`- React: "${content.react.text}"`);
    } else if (content.image) {
      console.log(`- Image Sent: [Buffer length: ${content.image.length} bytes]`);
      if (content.caption) {
        console.log(`  - Caption: "${content.caption.replace(/\n/g, " | ")}"`);
      }
    } else {
      console.log(`- Unknown payload:`, JSON.stringify(content));
    }
    return { key: { id: "mock-msg-id" } };
  }
};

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

async function run() {
  console.log("Starting WebSnap test...");
  await websnap.execute(mockSock, mockM, ["https://example.com"], mockConfig);
}

run();
