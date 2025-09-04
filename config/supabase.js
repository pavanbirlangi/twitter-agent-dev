module.exports = {
  url: process.env.SUPABASE_URL,
  key: process.env.SUPABASE_KEY,
  serviceRoleKey: process.env.SUPABASE_SERVICE_ROLE_KEY,
  
  // Table names
  tables: {
    tweetCycles: 'tweet_cycles',
    refinedTweets: 'refined_tweets'
  },

  // Status values
  status: {
    active: 'active',
    completed: 'completed',
    paused: 'paused'
  }
}; 