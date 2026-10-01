const axios = require('axios');

async function test() {
  try {
    const url = 'https://ahm7xmakki.com/api/alldl?url=https%3A%2F%2Fsnapchat.com%2Ft%2FeDVTYVsx';
    const res = await axios.get(url, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/119.0.0.0 Safari/537.36',
        'Accept': 'application/json, text/plain, */*',
        'Accept-Language': 'en-US,en;q=0.9',
        'Referer': 'https://ahm7xmakki.com/'
      }
    });
    console.log('Status:', res.status);
    console.log('Data:', res.data);
  } catch (error) {
    console.error('Error Status:', error.response ? error.response.status : 'No response');
    console.log('Headers:', error.response ? error.response.headers : 'No headers');
    console.log('Body:', error.response ? error.response.data : 'No body');
  }
}

test();
