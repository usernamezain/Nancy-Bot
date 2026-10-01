const { instagramGetUrl } = require('instagram-url-direct');

async function test() {
  try {
    const postUrl = 'https://www.instagram.com/p/C2Uo9r9BLnF/';
    const data = await instagramGetUrl(postUrl);
    console.log('Result Keys:', Object.keys(data));
    console.log('Result Detail:', JSON.stringify(data, null, 2));
  } catch (error) {
    console.error('Error:', error.message);
  }
}

test();
