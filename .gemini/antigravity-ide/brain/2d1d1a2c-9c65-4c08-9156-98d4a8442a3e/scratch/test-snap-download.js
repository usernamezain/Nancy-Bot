const axios = require("axios");

async function downloadSnap() {
  const shortUrl = "https://snapchat.com/t/eDVTYVsx";
  console.log("1. Fetching short URL...");
  try {
    const res = await axios.get(shortUrl, {
      headers: {
        "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36"
      }
    });
    const html = res.data;
    
    // Attempt to extract the __NEXT_DATA__ JSON state
    const match = html.match(/<script id="__NEXT_DATA__" type="application\/json">([^<]+)<\/script>/);
    if (!match) {
      throw new Error("Could not find __NEXT_DATA__ script in HTML.");
    }
    
    console.log("2. Parsing __NEXT_DATA__ JSON...");
    const json = JSON.parse(match[1]);
    
    // Traverse the JSON state to find the mediaUrl or contentUrl
    let mediaUrl = null;
    let title = "Snapchat Spotlight Video";
    
    // We can search for the first snap's mediaUrl
    const feed = json.props?.pageProps?.spotlightFeed?.spotlightStories || [];
    if (feed.length > 0) {
      const snap = feed[0]?.story?.snapList?.[0];
      mediaUrl = snap?.snapUrls?.mediaUrl || feed[0]?.metadata?.videoMetadata?.contentUrl;
      title = feed[0]?.metadata?.videoMetadata?.description || feed[0]?.metadata?.videoMetadata?.name || title;
    }
    
    if (!mediaUrl) {
      // Fallback search in raw string
      const mediaUrlMatch = html.match(/"mediaUrl":"(https:\/\/[^"]+)"/);
      if (mediaUrlMatch) {
        mediaUrl = mediaUrlMatch[1];
      }
    }
    
    if (!mediaUrl) {
      throw new Error("Could not find mediaUrl in Snapchat page state.");
    }
    
    console.log("3. Direct media URL found:", mediaUrl);
    console.log("4. Attempting to download media buffer...");
    
    const mediaRes = await axios.get(mediaUrl, {
      responseType: "arraybuffer",
      headers: {
        "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
        "Referer": "https://www.snapchat.com/"
      }
    });
    
    console.log("Download Success! Status:", mediaRes.status);
    console.log("Buffer length:", mediaRes.data.length, "bytes");
    console.log("Video Title:", title);
  } catch (error) {
    console.error("Snapchat download failed:", error.message);
  }
}

downloadSnap();
