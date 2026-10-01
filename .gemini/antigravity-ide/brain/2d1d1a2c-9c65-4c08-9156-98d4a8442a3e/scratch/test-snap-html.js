const axios = require("axios");
const fs = require("fs");

async function checkHtml() {
  const url = "https://snapchat.com/t/eDVTYVsx";
  console.log("Fetching Snapchat HTML...");
  try {
    const res = await axios.get(url, {
      headers: {
        "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36"
      }
    });
    const html = res.data;
    
    // Check if __NEXT_DATA__ exists
    if (html.includes("__NEXT_DATA__")) {
      console.log("Found __NEXT_DATA__!");
      const match = html.match(/<script id="__NEXT_DATA__" type="application\/json">([^<]+)<\/script>/);
      if (match) {
        console.log("JSON length:", match[1].length);
        const data = JSON.parse(match[1]);
        fs.writeFileSync("snap-data.json", JSON.stringify(data, null, 2));
        console.log("Saved snap-data.json to examine keys.");
        
        // Recursively search for keys containing ".mp4" or "media"
        const urls = [];
        function findUrls(obj) {
          if (!obj) return;
          if (typeof obj === "string") {
            if (obj.includes(".mp4") || obj.includes("video") || obj.includes("cf-media") || (obj.startsWith("http") && obj.includes("snapchat.com/"))) {
              urls.push(obj);
            }
            return;
          }
          if (typeof obj === "object") {
            for (let k in obj) {
              findUrls(obj[k]);
            }
          }
        }
        findUrls(data);
        console.log("Found matching values:", urls.slice(0, 10));
      }
    } else {
      console.log("__NEXT_DATA__ not found.");
    }
  } catch (error) {
    console.error("Error:", error.message);
  }
}

checkHtml();
