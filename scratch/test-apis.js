const axios = require("axios");
const dns = require("node:dns").promises;
const gis = require("g-i-s");

async function testAll() {
  console.log("=== Nancy Bot Open API Verification ===");

  // 1. DNS
  try {
    const ip = await dns.resolve4("google.com");
    console.log("✅ DNS Resolve (google.com): Success ->", ip);
  } catch (err) {
    console.error("❌ DNS Resolve Failed:", err.message);
  }

  // 2. HTTP.cat
  try {
    const res = await axios.head("https://http.cat/200.jpg");
    console.log("✅ HTTP.cat (200.jpg): Success -> Status", res.status);
  } catch (err) {
    console.error("❌ HTTP.cat Failed:", err.message);
  }

  // 3. GitClone URL (GitHub archive refs)
  try {
    const res = await axios.head("https://github.com/usernamezain/Nancy-Bot/archive/refs/heads/main.zip");
    console.log("✅ GitHub main.zip check: Success -> Status", res.status);
  } catch (err) {
    console.error("❌ GitHub main.zip check Failed:", err.message);
  }

  // 4. StackOverflow API
  try {
    const res = await axios.get("https://api.stackexchange.com/2.3/search/advanced", {
      params: { order: "desc", sort: "relevance", q: "javascript", site: "stackoverflow", pagesize: 1 }
    });
    console.log("✅ StackOverflow API: Success -> Found", res.data?.items?.length, "items");
  } catch (err) {
    console.error("❌ StackOverflow API Failed:", err.message);
  }

  // 5. Microlink API
  try {
    const res = await axios.get("https://api.microlink.io/?url=https://google.com&screenshot=true&meta=true");
    console.log("✅ Microlink API: Success -> Status", res.data?.status, "Title:", res.data?.data?.title);
  } catch (err) {
    console.error("❌ Microlink API Failed:", err.message);
  }

  // 6. RandomUser API
  try {
    const res = await axios.get("https://randomuser.me/api/");
    console.log("✅ RandomUser API: Success -> Generated", res.data?.results?.[0]?.name?.first);
  } catch (err) {
    console.error("❌ RandomUser API Failed:", err.message);
  }

  // 7. Scryfall API
  try {
    const res = await axios.get("https://api.scryfall.com/cards/search", { params: { q: "dragon" } });
    console.log("✅ Scryfall API: Success -> Found", res.data?.data?.length, "cards");
  } catch (err) {
    console.error("❌ Scryfall API Failed:", err.message);
  }

  // 8. GIS Image Scraper
  try {
    await new Promise((resolve, reject) => {
      gis("cats", (error, results) => {
        if (error) {
          reject(error);
        } else {
          console.log("✅ GIS Image Scraper: Success -> Found", results.length, "results");
          resolve();
        }
      });
    });
  } catch (err) {
    console.error("❌ GIS Image Scraper Failed:", err.message);
  }
}

testAll();
