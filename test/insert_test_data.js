require('dotenv').config();
const supabaseService = require('../services/supabase_client');
const logger = require('../utils/logger');

// Set to production mode
process.env.NODE_ENV = 'production';

async function insertTestData() {
  try {
    console.log('Inserting test data into tweet_cycles table...');

    const testCycle = {
      storedTweets: [
        {
          id: 'test_tweet_1',
          text: 'This is a test tweet about #AI and #WebDevelopment',
          created_at: new Date().toISOString(),
          public_metrics: { like_count: 10, reply_count: 2, retweet_count: 5 },
          author_id: 'test_author_1'
        },
        {
          id: 'test_tweet_2',
          text: 'Another test tweet about #Shopify development',
          created_at: new Date().toISOString(),
          public_metrics: { like_count: 15, reply_count: 3, retweet_count: 7 },
          author_id: 'test_author_2'
        }
      ]
    };

    const result = await supabaseService.storeTweetCycle(testCycle);
    console.log('\nTest data inserted successfully!');
    console.log('Cycle ID:', result.id);
    console.log('Status:', result.status);
    console.log('Stored Tweets:', result.stored_tweets.length);
    console.log('Next Search Date:', new Date(result.next_search_date).toLocaleString());
    
  } catch (error) {
    console.error('Error inserting test data:', error);
    console.error('Error details:', error.details || 'No additional details');
  }
}

insertTestData(); 