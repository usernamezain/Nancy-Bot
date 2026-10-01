const btch = require("btch-downloader");

async function testUrl(fnName, url) {
  console.log(`\n========================================`);
  console.log(`TESTING btch.${fnName} WITH: ${url}`);
  console.log(`========================================`);
  try {
    const res = await btch[fnName](url);
    console.log("Result:", JSON.stringify(res, null, 2));
  } catch (error) {
    console.error("Error:", error.message);
  }
}

async function run() {
  // Test Instagram direct downloader (igdl)
  await testUrl("igdl", "https://www.instagram.com/reel/DZDNUGMscCI/?igsh=MThnYzhtYnN2dnEzdg==");

  // Test Pinterest direct downloader (pinterest)
  await testUrl("pinterest", "https://www.pinterest.com/pin/124552745935749321/");

  // Test All-In-One (aio) with Snapchat
  await testUrl("aio", "https://snapchat.com/t/eDVTYVsx");

  // Test SoundCloud downloader with a valid track
  await testUrl("soundcloud", "https://soundcloud.com/drake-official/back-to-back");

  // Test CapCut downloader
  await testUrl("capcut", "https://www.capcut.com/t/Zs82YVsx/");
}

run();
