const axios = require("axios");
const fs = require("fs");

async function testWebsnap() {
  const url = "https://ahm7xmakki.com/api/websnap?url=https://google.com";
  console.log("Requesting websnap API...");
  try {
    const res = await axios.get(url, {
      headers: {
        "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36"
      }
    });
    console.log("Success! Content-Type:", res.headers["content-type"]);
    console.log("Data length:", res.data.length);
  } catch (error) {
    console.error("Failed:", error.message);
    if (error.response) {
      console.log("Status:", error.response.status);
      console.log("Headers:", JSON.stringify(error.response.headers, null, 2));
      fs.writeFileSync("websnap-error.html", error.response.data);
      console.log("Saved error HTML to websnap-error.html");
    }
  }
}

testWebsnap();
