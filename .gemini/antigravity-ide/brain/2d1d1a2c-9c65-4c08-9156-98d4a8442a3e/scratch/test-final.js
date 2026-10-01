const path = require("path");
const alld = require(path.join(__dirname, "../../../../../plugins/downloader/alld/index.js"));

// Mock sock object to intercept and log sent messages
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
    } else {
      // It's media
      const mediaTypes = ["video", "image", "audio"];
      let foundType = null;
      for (const t of mediaTypes) {
        if (content[t]) {
          foundType = t;
          break;
        }
      }
      
      if (foundType) {
        const val = content[foundType];
        const isBuf = Buffer.isBuffer(val);
        console.log(`- Media Sent: [Type: ${foundType.toUpperCase()}]`);
        console.log(`  - Content Is Buffer: ${isBuf}`);
        if (isBuf) {
          console.log(`  - Buffer Size: ${val.length} bytes`);
        } else {
          console.log(`  - Content Value:`, val);
        }
        if (content.caption) {
          console.log(`  - Caption: "${content.caption.replace(/\n/g, " | ")}"`);
        }
      } else {
        console.log(`- Unknown message payload:`, JSON.stringify(content));
      }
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

async function test(url) {
  console.log(`\n==================================================`);
  console.log(`STARTING VALIDATION TEST FOR URL: ${url}`);
  console.log(`==================================================`);
  try {
    await alld.execute(mockSock, mockM, [url], mockConfig);
  } catch (error) {
    console.error("Test execution threw error:", error);
  }
}

async function run() {
  // Test Snapchat spotlight
  await test("https://snapchat.com/t/eDVTYVsx");

  // Test Instagram Reel
  await test("https://www.instagram.com/reel/DZDNUGMscCI/?igsh=MThnYzhtYnN2dnEzdg==");

  // Test Pinterest image/video
  await test("https://www.pinterest.com/pin/124552745935749321/");

  // Test SoundCloud track
  await test("https://soundcloud.com/nocopyrightsounds/cartoon-on-on-feat-daniel-levi-ncs-release");
}

run();
