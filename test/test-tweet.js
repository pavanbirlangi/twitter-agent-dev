require('dotenv').config();
const { TwitterApi } = require('twitter-api-v2');
const tweetCreator = require('../agent/create_tweet');
const logger = require('../utils/logger');

async function testTwitterConnection() {
    try {
        console.log('Initializing Twitter client...');
        const client = new TwitterApi({
            appKey: process.env.TWITTER_API_KEY,
            appSecret: process.env.TWITTER_API_SECRET,
            accessToken: process.env.TWITTER_ACCESS_TOKEN,
            accessSecret: process.env.TWITTER_ACCESS_SECRET,
        });

        console.log('Testing API connection...');
        const user = await client.v2.me();
        console.log('Successfully connected to Twitter API!');
        console.log('User:', user.data);
    } catch (error) {
        console.error('Error details:', {
            message: error.message,
            code: error.code,
            status: error.status,
            data: error.data
        });
        throw error;
    }
}

async function testTweetCreation() {
    try {
        console.log('Testing tweet creation...');
        
        // Test tweet generation
        const tweetOptions = await tweetCreator.createAndPostTweet();
        
        console.log('Tweet created successfully!');
        console.log('Tweet details:', tweetOptions);
        
        // Check if tweet was posted
        if (tweetOptions && tweetOptions.data && tweetOptions.data.id) {
            console.log('✅ Tweet posted successfully!');
            console.log('Tweet ID:', tweetOptions.data.id);
            console.log('Tweet URL:', `https://twitter.com/your_username/status/${tweetOptions.data.id}`);
        } else {
            console.log('❌ Tweet creation failed!');
        }
    } catch (error) {
        console.error('Error testing tweet:', error);
    }
}

testTwitterConnection().catch(console.error); 
testTweetCreation(); 