require('dotenv').config();
const { TwitterApi } = require('twitter-api-v2');

async function testOAuth1() {
  try {
    console.log('Testing OAuth 1.0a configuration...');
    
    // Initialize with OAuth 1.0a credentials
    const client = new TwitterApi({
      appKey: process.env.TWITTER_API_KEY,
      appSecret: process.env.TWITTER_API_SECRET,
      accessToken: process.env.TWITTER_ACCESS_TOKEN,
      accessSecret: process.env.TWITTER_ACCESS_SECRET,
    });

    // Test getting user info
    console.log('\nTesting user info...');
    const user = await client.v2.me();
    console.log('User info:', user.data);

    // Test posting a tweet
    console.log('\nTesting tweet posting...');
    const tweet = await client.v2.tweet('Testing Twitter API with OAuth 1.0a 🤖');
    console.log('Tweet posted:', tweet.data);

    console.log('\nAll tests passed successfully! 🎉');
  } catch (error) {
    console.error('Error:', error);
  }
}

testOAuth1(); 