const axios = require("axios");

async function testFetchBuffer() {
  // Use the actual Instagram CDN URL returned in our previous successful scrape
  const mediaUrl = "https://instagram.fkhi28-1.fna.fbcdn.net/o1/v/t2/f2/m86/AQOfY-d74wybwb6cmNa9iLPDDh2zGjoudrAV7cwGWyjxGhsyJCHoxe2ST_sLbpaNeKmKx4mmZScBl6w_Z-xk-peLEHSQelngZoFo3As.mp4?_nc_cat=103&_nc_oc=Adr0CeKiv21VKmKKLPKgKjFyDz8pdWq-2NjBhdXWqYlcUC5hb-4w3by_lwQVH1av_Rk&_nc_sid=5e9851&_nc_ht=instagram.fkhi28-1.fna.fbcdn.net&_nc_ohc=AOhMUmsCYXMQ7kNvwFwrkM7&efg=eyJ2ZW5jb2RlX3RhZyI6Inhwdl9wcm9ncmVzc2l2ZS5JTlNUQUdSQU0uQ0xJUFMuQzMuNzIwLmRhc2hfYmFzZWxpbmVfMV92MSIsInhwdl9hc3NldF9pZCI6NDQxMDA1NzI1NTg5MTYxMiwiYXNzZXRfYWdlX2RheXMiOjIwLCJ2aV91c2VjYXNlX2lkIjoxMDA5OSwiZHVyYXRpb25fcyI6MTYsInVybGdlbl9zb3VyY2UiOiJ3d3cifQ%3D%3D&ccb=17-1&vs=718586ff140b5018&_nc_vs=HBksFQIYUmlnX3hwdl9yZWVsc19wZXJtYW5lbnRfc3JfcHJvZC8wQjRDOTc1RDI4NUZFQzNEMTFBOEY2RTZCQzYxQzdCM192aWRlb19kYXNoaW5pdC5tcDQVAALIARIAFQIYUWlnX3hwdl9wbGFjZW1lbnRfcGVybWFuZW50X3YyLzBCNDg4RUE4QUE4NDVCRTFFRjMxRjYwQzE0MjIxQ0I3X2F1ZGlvX2Rhc2hpbml0Lm1wNBUCAsgBEgAoABgAGwKIB3VzZV9vaWwBMRJwcm9ncmVzc2l2ZV9yZWNpcGUBMRUAACa4yumCj7vVDxUCKAJDMywXQDCZmZmZmZoYEmRhc2hfYmFzZWxpbmVfMV92MREAdf4HZeadAQA&_nc_gid=3GLyu3D0ijJkPOEMTv5ohw&_nc_zt=28&_nc_ss=7a22e&oh=00_Af-j1O2xWbdFoJ_nf1m_yDFIjiUlV3_lu-AKlTaJzN26RA&oe=6A3A24D8";
  
  console.log("Fetching media URL to Buffer...");
  try {
    const headers = {
      "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
      "Accept": "*/*",
      "Accept-Encoding": "identity"
    };
    
    const response = await axios.get(mediaUrl, {
      responseType: "arraybuffer",
      headers,
      timeout: 30000
    });
    
    console.log("Buffer Fetch Success!");
    console.log("Status:", response.status);
    console.log("Data Length:", response.data.length, "bytes");
    console.log("Is Buffer:", Buffer.isBuffer(Buffer.from(response.data)));
  } catch (error) {
    console.error("Buffer Fetch Error:", error.message);
    if (error.response) {
      console.error("Status:", error.response.status);
    }
  }
}

testFetchBuffer();
