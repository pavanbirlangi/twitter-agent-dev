require('dotenv').config();
const replyTweet = require('./agent/reply_tweet');
const createTweet = require('./agent/create_tweet');
const logger = require('./utils/logger');
const apiTracker = require('./utils/api_tracker');

async function testFullFlow() {
  try {
    console.log('Testing full Twitter bot functionality...');
    
    // Test create_tweet
    console.log('\n1. Testing create_tweet...');
    await createTweet.createAndPostTweet();
    console.log('Create functionality tested successfully');
    
    // Test reply_tweet
    console.log('\n2. Testing reply_tweet...');
    await replyTweet.findAndReply();
    console.log('Reply functionality tested successfully');
    
    // Check API usage status
    const twitterUsage = apiTracker.getMonthlyUsage('twitter');
    console.log('\nCurrent Twitter API Usage Status:');
    console.log(`- Used: ${twitterUsage.used}`);
    console.log(`- Limit: ${twitterUsage.limit}`);
    console.log(`- Remaining: ${twitterUsage.remaining}`);
    console.log('- Halted Operations:');
    console.log(`  - Search: ${apiTracker.isOperationHalted('twitter', 'search')}`);
    console.log(`  - Reply: ${apiTracker.isOperationHalted('twitter', 'reply')}`);
    
    if (twitterUsage.used >= 90) {
      console.log('\n⚠️ Warning: Twitter API usage is at or above 90% of monthly limit');
      console.log('Search and Reply operations will be halted until next month');
    }
    
    console.log('\nAll tests completed successfully! 🎉');
  } catch (error) {
    console.error('Error in test flow:', error);
  }
}

testFullFlow(); 