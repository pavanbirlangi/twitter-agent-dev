module.exports = {
  // Operation toggles
  operations: {
    create: true,  // Toggle for tweet creation
    search: false,  // Toggle for tweet searching
    reply: false    // Toggle for tweet replying
  },

  // Tweet settings
  tweet: {
    frequency: "4h", // How often to tweet (can be '1h', '4h', '1d', etc.)
    maxLength: 280,
    models: {
      generation: "deepseek/deepseek-prover-v2:free", // For generating tweets
      selection: "meta-llama/llama-4-maverick:free"   // For selecting best tweet
    },
    temperature: 0.7,
    maxTweetsPerDay: 4,
  },

  // Reply settings
  reply: {
    searchFrequency: "4d", // Search for new tweets every 4 days
    replyFrequency: "6h", // Reply to stored tweets every 6 hours
    maxStoredTweets: 8, // Store up to 8 filtered tweets (4 per day × 2 days)
    searchKeywords: [
      "shopify",
      "node.js",
      "django",
      "postgresql",
      "saas",
      '"ai agent"',
      "freelancer",
      "aws ec2",
    ],
    minLikes: 0, // Minimum likes to consider a tweet
    maxRepliesPerDay: 1, // One reply every 6 hours = 4 per day
    avoidUsers: [], // Users to avoid replying to
    cooldownHours: 24, // Hours to wait before replying to same user
  },

  // API rate limits
  rateLimits: {
    twitter: {
      tweets: 50, // Per 15 minutes
      replies: 50, // Per 15 minutes
      search: 180, // Per 15 minutes
    },
    openrouter: {
      requests: 100, // Per minute
    },
  },
};
