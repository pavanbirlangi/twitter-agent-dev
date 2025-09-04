require('dotenv').config();
const { TwitterApi } = require('twitter-api-v2');
const readline = require('readline');

const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout
});

async function getRefreshToken() {
  try {
    // Initialize the client with your app credentials
    const client = new TwitterApi({
      clientId: process.env.TWITTER_CLIENT_ID,
      clientSecret: process.env.TWITTER_CLIENT_SECRET,
    });

    // Generate the authorization URL
    const { url, codeVerifier, state } = client.generateOAuth2AuthLink(
      'http://localhost:3000/callback',
      { scope: ['tweet.read', 'tweet.write', 'users.read', 'offline.access'] }
    );

    console.log('Please visit this URL to authorize the application:');
    console.log(url);
    console.log('\nAfter authorizing, you will be redirected to localhost:3000/callback');
    console.log('Please enter the code from the URL:');

    rl.question('Enter the code: ', async (code) => {
      try {
        // Exchange the code for tokens
        const { accessToken, refreshToken } = await client.loginWithOAuth2({
          code,
          codeVerifier,
          redirectUri: 'http://localhost:3000/callback'
        });

        console.log('\nYour tokens:');
        console.log('Access Token:', accessToken);
        console.log('Refresh Token:', refreshToken);
        console.log('\nAdd these to your .env file:');
        console.log(`TWITTER_ACCESS_TOKEN=${accessToken}`);
        console.log(`TWITTER_REFRESH_TOKEN=${refreshToken}`);

        rl.close();
      } catch (error) {
        console.error('Error getting tokens:', error);
        rl.close();
      }
    });
  } catch (error) {
    console.error('Error:', error);
    rl.close();
  }
}

getRefreshToken(); 