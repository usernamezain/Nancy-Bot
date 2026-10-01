const axios = require('axios');

async function testPinterest() {
  try {
    const pinUrl = 'https://www.pinterest.com/pin/124552745935749321/'; // Standard public Pin
    const res = await axios.get(pinUrl, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/115.0.0.0 Safari/537.36'
      }
    });
    const html = res.data;
    const ogVideo = html.match(/<meta\s+property="og:video"\s+content="([^"]+)"/i)?.[1];
    const ogImage = html.match(/<meta\s+property="og:image"\s+content="([^"]+)"/i)?.[1];
    console.log({ ogVideo, ogImage });
  } catch (error) {
    console.error('Error:', error.message);
  }
}

testPinterest();
