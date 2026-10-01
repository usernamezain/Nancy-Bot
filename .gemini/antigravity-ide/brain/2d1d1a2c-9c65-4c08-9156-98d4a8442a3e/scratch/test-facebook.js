const fb = require('@renpwn/fb-downloader');
console.log('Facebook Exports:', fb);

async function test() {
  try {
    // Test with a mock or standard URL
    const result = await fb('https://www.facebook.com/watch?v=1234567890');
    console.log('Result Keys:', Object.keys(result));
    console.log('Result Detail:', JSON.stringify(result, null, 2));
  } catch (error) {
    console.error('Error:', error.message);
  }
}
test();
