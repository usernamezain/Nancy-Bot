const axios = require("axios");

async function testEndpoint(endpoint, url) {
  const target = `https://backend1.tioo.eu.org/${endpoint}?url=${encodeURIComponent(url)}`;
  console.log(`\nTesting GET: ${target}`);
  try {
    const res = await axios.get(target, { timeout: 15000 });
    console.log("Success! Status:", res.status);
    console.log("Data:", JSON.stringify(res.data, null, 2));
  } catch (error) {
    console.error("Error:", error.message);
    if (error.response) {
      console.error("Response Status:", error.response.status);
      console.error("Response Data:", error.response.data);
    }
  }
}

async function run() {
  // Test SoundCloud with a real NCS track
  await testEndpoint("soundcloud", "https://soundcloud.com/nocopyrightsounds/cartoon-on-on-feat-daniel-levi-ncs-release");
  
  // Test if there is a snapchat endpoint
  await testEndpoint("snapchat", "https://snapchat.com/t/eDVTYVsx");
  
  // Test CapCut with the correct URL structure (template-detail instead of shortlink)
  await testEndpoint("capcut", "https://www.capcut.com/template-detail/7299286607478181121");
}

run();
