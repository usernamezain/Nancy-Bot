const { Downloader } = require('@tobyg74/tiktok-api-dl');

async function test() {
  try {
    const data = await Downloader('https://www.tiktok.com/@khaby.lame/video/6981864143343897861');
    console.log(JSON.stringify(data, null, 2));
  } catch (error) {
    console.error('Error:', error.message);
  }
}

test();
