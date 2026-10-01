const axios = require('axios');

async function searchYouTube(query) {
  try {
    const searchUrl = `https://www.youtube.com/results?search_query=${encodeURIComponent(query)}`;
    const res = await axios.get(searchUrl, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/115.0.0.0 Safari/537.36'
      }
    });
    const html = res.data;
    
    // Look for videoId patterns in the HTML script tag JSON blocks
    const match = html.match(/"videoId":"([a-zA-Z0-9_-]{11})"/);
    if (match) {
      console.log('Found video ID:', match[1]);
      console.log('Video Link:', `https://www.youtube.com/watch?v=${match[1]}`);
    } else {
      // Fallback simple search link matcher
      const watchMatch = html.match(/\/watch\?v=([a-zA-Z0-9_-]{11})/);
      if (watchMatch) {
        console.log('Found video ID (watch fallback):', watchMatch[1]);
      } else {
        console.log('No video ID found in HTML.');
      }
    }
  } catch (error) {
    console.error('Error:', error.message);
  }
}

searchYouTube('The Weeknd Blinding Lights');
