require('dotenv').config();
const { TwitterApi } = require('twitter-api-v2');

async function testTwitter() {
  try {
    console.log('Testing Twitter API with OAuth 2.0...');
    
    const client = new TwitterApi({
      clientId: process.env.TWITTER_CLIENT_ID,
      clientSecret: process.env.TWITTER_CLIENT_SECRET,
      accessToken: process.env.TWITTER_ACCESS_TOKEN,
      refreshToken: process.env.TWITTER_REFRESH_TOKEN,
    });

    // Test getting user info
    console.log('\nTesting user info...');
    const user = await client.v2.me();
    console.log('User info:', user.data);

    // Test posting a tweet
    console.log('\nTesting tweet posting...');
    const tweet = await client.v2.tweet('Testing Twitter API with OAuth 2.0 🚀');
    console.log('Tweet posted:', tweet.data);

    console.log('\nAll tests passed successfully! 🎉');
  } catch (error) {
    console.error('Error:', error);
  }
}

testTwitter(); 