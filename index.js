require('dotenv').config();
const tweetCreator = require('./agent/create_tweet');
const replyEngine = require('./agent/reply_tweet');
const logger = require('./utils/logger');
const settings = require('./config/settings');
const apiTracker = require('./utils/api_tracker');

// Initialize services
async function initialize() {
  try {
    // Validate environment variables
    const requiredEnvVars = [
      'TWITTER_API_KEY',
      'TWITTER_API_SECRET',
      'TWITTER_ACCESS_TOKEN',
      'TWITTER_ACCESS_SECRET',
      'OPENROUTER_API_KEY',
      'SUPABASE_URL',
      'SUPABASE_SERVICE_ROLE_KEY'
    ];

    const missingVars = requiredEnvVars.filter(varName => !process.env[varName]);
    if (missingVars.length > 0) {
      throw new Error(`Missing required environment variables: ${missingVars.join(', ')}`);
    }

    logger.info('Starting Twitter Agent...');

    // Check API status
    const twitterStatus = apiTracker.getMonthlyUsage('twitter');
    logger.info('Twitter API Status', {
      used: twitterStatus.used,
      limit: twitterStatus.limit,
      remaining: twitterStatus.remaining,
      haltedOperations: twitterStatus.haltedOperations
    });

    // Start agents if not halted
    if (!apiTracker.isOperationHalted('twitter', 'create')) {
      tweetCreator.start();
    }
    
    if (!apiTracker.isOperationHalted('twitter', 'reply')) {
      replyEngine.start();
    }

    logger.info('Twitter Agent started successfully');

    // Handle graceful shutdown
    process.on('SIGINT', async () => {
      logger.info('Shutting down Twitter Agent...');
      tweetCreator.stop();
      replyEngine.stop();
      process.exit(0);
    });

    process.on('SIGTERM', async () => {
      logger.info('Shutting down Twitter Agent...');
      tweetCreator.stop();
      replyEngine.stop();
      process.exit(0);
    });

  } catch (error) {
    logger.error('Error initializing Twitter Agent', { error: error.message });
    process.exit(1);
  }
}

// Run the agent
initialize(); 