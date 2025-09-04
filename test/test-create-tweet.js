require('dotenv').config();
const tweetCreator = require('../agent/create_tweet');

async function testCreateTweet() {
    try {
        console.log('Testing tweet creation...');
        const result = await tweetCreator.createAndPostTweet();
        console.log('Tweet created successfully:', result);
    } catch (error) {
        console.error('Error creating tweet:', error);
    }
}

testCreateTweet(); 