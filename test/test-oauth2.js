require('dotenv').config();
const { TwitterApi } = require('twitter-api-v2');

async function testOAuth2() {
  try {
    console.log('Testing OAuth 2.0 configuration...');
    
    // Initialize with just client credentials
    const client = new TwitterApi({
      clientId: process.env.TWITTER_CLIENT_ID,
      clientSecret: process.env.TWITTER_CLIENT_SECRET,
    });

    // Generate auth link
    const { url, codeVerifier, state } = client.generateOAuth2AuthLink(
      'http://localhost:3000/callback',
      { scope: ['tweet.read', 'tweet.write', 'users.read', 'offline.access'] }
    );

    console.log('\nPlease visit this URL to authorize the application:');
    console.log(url);
    console.log('\nAfter authorizing, you will be redirected. Copy the "code" parameter from the URL.');
    console.log('The URL will look like: http://localhost:3000/callback?state=xxx&code=xxx');

    // Wait for user input
    const readline = require('readline').createInterface({
      input: process.stdin,
      output: process.stdout
    });

    readline.question('\nEnter the code from the URL: ', async (code) => {
      try {
        // Get tokens
        const { accessToken, refreshToken: newRefreshToken } = await client.loginWithOAuth2({
          code,
          codeVerifier,
          redirectUri: 'http://localhost:3000/callback',
        });

        console.log('\nNew tokens received:');
        console.log('Access Token:', accessToken);
        console.log('Refresh Token:', newRefreshToken);
        console.log('\nUpdate your .env file with these new tokens');

        readline.close();
      } catch (error) {
        console.error('Error getting tokens:', error);
        readline.close();
      }
    });

  } catch (error) {
    console.error('Error in OAuth flow:', error);
  }
}

testOAuth2(); 