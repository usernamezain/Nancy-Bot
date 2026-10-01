const axios = require("axios");

async function followRedirect() {
  const url = "https://snapchat.com/t/eDVTYVsx";
  console.log("Requesting Snapchat URL...");
  try {
    const res = await axios.get(url, {
      maxRedirects: 5,
      headers: {
        "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36"
      }
    });
    console.log("Final URL:", res.request.res.responseUrl);
    console.log("Response Status:", res.status);
    console.log("HTML length:", res.data.length);
    
    // Check if the page contains direct video or image links
    const matches = res.data.match(/https:\/\/[a-zA-Z0-9_/.-]+\.mp4[a-zA-Z0-9_?=&.-]*/g);
    console.log("Any .mp4 matches in HTML:", matches ? matches.slice(0, 5) : "None");
    
    // Look for video tags or JSON blobs
    const videoMatch = res.data.match(/"streamingMediaUrl":"([^"]+)"/);
    console.log("streamingMediaUrl match:", videoMatch ? videoMatch[1] : "None");
    
    const snapMedia = res.data.match(/"snapMediaUrl":"([^"]+)"/);
    console.log("snapMediaUrl match:", snapMedia ? snapMedia[1] : "None");

    const ogVideo = res.data.match(/meta property="og:video" content="([^"]+)"/);
    console.log("og:video match:", ogVideo ? ogVideo[1] : "None");

    const ogImage = res.data.match(/meta property="og:image" content="([^"]+)"/);
    console.log("og:image match:", ogImage ? ogImage[1] : "None");
  } catch (error) {
    console.error("Error following redirect:", error.message);
  }
}

followRedirect();
