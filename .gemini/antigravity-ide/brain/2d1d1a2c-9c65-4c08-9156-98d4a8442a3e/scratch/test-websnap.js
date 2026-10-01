const axios = require("axios");
const path = require("path");
const { fetchBuffer } = require(path.join(__dirname, "../../../../../lib/utils.js"));
const fs = require("fs");

async function testWebsnap() {
  const targetUrl = "https://example.com";
  
  // 1. Test AHM7xMakki API websnap
  const baseApi = "https://ahm7xmakki.com/api";
  const ahmUrl = `${baseApi}/websnap?url=${encodeURIComponent(targetUrl)}&full=true`;
  console.log("Testing AHM7xMakki websnap URL:", ahmUrl);
  
  try {
    const buffer = await fetchBuffer(ahmUrl);
    console.log("AHM7xMakki Success! Buffer length:", buffer.length);
    fs.writeFileSync("ahm-snap.png", buffer);
    console.log("Saved screenshot to ahm-snap.png");
  } catch (error) {
    console.error("AHM7xMakki websnap failed:", error.message);
    if (error.response) {
      console.error("Status:", error.response.status);
    }
  }

  // 2. Test Microlink open screenshot API
  const microUrl = `https://api.microlink.io?url=${encodeURIComponent(targetUrl)}&screenshot=true&embed=screenshot.url`;
  console.log("\nTesting Microlink screenshot URL:", microUrl);
  try {
    const buffer = await fetchBuffer(microUrl);
    console.log("Microlink Success! Buffer length:", buffer.length);
    fs.writeFileSync("micro-snap.png", buffer);
    console.log("Saved screenshot to micro-snap.png");
  } catch (error) {
    console.error("Microlink websnap failed:", error.message);
  }
}

testWebsnap();
