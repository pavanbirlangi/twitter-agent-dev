const { TwitterApi } = require('twitter-api-v2');
const settings = require('../config/settings');
const logger = require('../utils/logger');
const mockTweets = require('./mock_tweets');
const apiTracker = require('../utils/api_tracker');

class TwitterService {
  constructor() {
    // OAuth 1.0a client
    this.client = new TwitterApi({
      appKey: process.env.TWITTER_API_KEY,
      appSecret: process.env.TWITTER_API_SECRET,
      accessToken: process.env.TWITTER_ACCESS_TOKEN,
      accessSecret: process.env.TWITTER_ACCESS_SECRET,
    });
    
    this.rwClient = this.client.readWrite;
    this.lastRequestTime = null;
    this.retryCount = 0;
    this.maxRetries = 3;
    this.minRequestInterval = 2000; // 2 seconds between requests
    this.useMockData = process.env.NODE_ENV === 'development';
  }

  async throttleRequest() {
    if (this.lastRequestTime) {
      const timeSinceLastRequest = Date.now() - this.lastRequestTime;
      if (timeSinceLastRequest < this.minRequestInterval) {
        const waitTime = this.minRequestInterval - timeSinceLastRequest;
        await new Promise(resolve => setTimeout(resolve, waitTime));
      }
    }
    this.lastRequestTime = Date.now();
  }

  async waitForRateLimit(resetTime) {
    const now = Date.now();
    const waitTime = Math.max(0, resetTime * 1000 - now);
    if (waitTime > 0) {
      logger.info(`Rate limit hit, waiting ${Math.ceil(waitTime / 1000)} seconds`);
      await new Promise(resolve => setTimeout(resolve, waitTime));
      this.retryCount = 0; // Reset retry count after waiting
    }
  }

  async handleRateLimit(error) {
    // Check for monthly usage cap error
    if (error.data?.type === 'https://api.twitter.com/2/problems/usage-capped') {
      logger.error('Monthly usage cap exceeded', {
        product: error.data.product_name,
        period: error.data.period,
        scope: error.data.scope
      });
      return false; // Don't retry when we've hit the monthly cap
    }

    if (error.rateLimit) {
      const resetTime = error.rateLimit.reset;
      const waitTime = Math.max(0, resetTime * 1000 - Date.now());
      
      logger.warn('Rate limit hit', {
        endpoint: error.endpoint,
        resetTime: new Date(resetTime * 1000).toISOString(),
        waitTime: Math.ceil(waitTime / 1000),
        remaining: error.rateLimit.remaining,
        limit: error.rateLimit.limit
      });

      if (waitTime > 0) {
        await new Promise(resolve => setTimeout(resolve, waitTime));
      }
      
      this.retryCount++;
      if (this.retryCount <= this.maxRetries) {
        return true;
      }
    }
    return false;
  }

  async checkMonthlyLimit(operation) {
    if (this.useMockData) return true;
    
    if (apiTracker.isOperationHalted('twitter', operation)) {
      const usage = apiTracker.getMonthlyUsage('twitter');
      logger.warn(`Twitter API ${operation} operation halted due to monthly limit`, {
        used: usage.used,
        limit: usage.limit,
        resumeDate: apiTracker.haltUntil,
        haltedOperations: usage.haltedOperations
      });
      return false;
    }
    return true;
  }

  async postTweet(tweetText) {
    try {
      // Check if create operation is halted
      if (apiTracker.isOperationHalted('twitter', 'create')) {
        logger.info('Tweet creation is currently halted');
        return null;
      }

      await this.throttleRequest();
      
      if (tweetText.length > settings.tweet.maxLength) {
        throw new Error(`Tweet exceeds ${settings.tweet.maxLength} characters`);
      }

      const tweet = await this.rwClient.v2.tweet(tweetText);
      logger.info('Tweet posted successfully', { tweetId: tweet.data.id });
      return tweet;
    } catch (error) {
      if (await this.handleRateLimit(error)) {
        return this.postTweet(tweetText);
      }
      logger.error('Error posting tweet', { error: error.message });
      throw error;
    }
  }

  async searchTweets(query, options = {}) {
    try {
      // Use mock data in development mode
      if (this.useMockData) {
        logger.info('Using mock data for tweet search', { query });
        return mockTweets;
      }

      // Check if search operation is halted
      if (apiTracker.isOperationHalted('twitter', 'search')) {
        logger.info('Tweet search is currently halted');
        return [];
      }

      // Check monthly limit before proceeding
      if (!(await this.checkMonthlyLimit('search'))) {
        logger.warn('Search skipped - Monthly API limit reached');
        return [];
      }

      await this.throttleRequest();
      
      const searchOptions = {
        'tweet.fields': ['created_at', 'public_metrics', 'author_id'],
        'user.fields': ['username', 'name'],
        max_results: 10, // Increased from 1 to 10 to get more results
        ...options
      };

      // Track tweet retrieval count
      global.tweetRetrievalCount = (global.tweetRetrievalCount || 0) + searchOptions.max_results;
      
      if (global.tweetRetrievalCount > 90) {
        logger.warn("🚫 Approaching monthly tweet retrieval cap — pausing search");
        return [];
      }

      logger.info('Making Twitter search API call', { 
        query, 
        options: searchOptions,
        retrievalCount: global.tweetRetrievalCount 
      });
      
      const result = await this.rwClient.v2.search(query, searchOptions);
      
      // Track the API call
      apiTracker.logAPICall('twitter', 'search', result);
      
      // Extract tweets from the Paginator response
      const tweets = result._realData?.data ?? [];
      
      if (!Array.isArray(tweets) || tweets.length === 0) {
        logger.warn('No tweets found for query', { query });
        return [];
      }

      logger.info('Search results', { 
        query,
        totalTweets: tweets.length,
        remainingCalls: apiTracker.getRemainingCalls('twitter', 'search'),
        retrievalCount: global.tweetRetrievalCount
      });

      return tweets;
    } catch (error) {
      logger.error('Error searching tweets', { 
        error: error.message,
        code: error.code,
        status: error.status,
        data: error.data,
        headers: error.response?.headers
      });
      
      if (await this.handleRateLimit(error)) {
        return this.searchTweets(query, options);
      }
      throw error;
    }
  }

  async replyToTweet(tweetId, replyText) {
    try {
      // Use mock data in development mode
      if (this.useMockData) {
        logger.info('Using mock data for reply', { tweetId, replyText });
        return {
          data: {
            id: `mock_reply_${Date.now()}`,
            text: replyText,
            in_reply_to_tweet_id: tweetId
          }
        };
      }

      // Check if reply operation is halted
      if (apiTracker.isOperationHalted('twitter', 'reply')) {
        logger.info('Tweet reply is currently halted');
        return null;
      }

      // Check monthly limit before proceeding
      if (!(await this.checkMonthlyLimit('reply'))) {
        logger.warn('Reply skipped - Monthly API limit reached');
        return null;
      }

      await this.throttleRequest();
      
      if (replyText.length > settings.tweet.maxLength) {
        throw new Error(`Reply exceeds ${settings.tweet.maxLength} characters`);
      }

      logger.info('Making Twitter reply API call', { tweetId });
      const reply = await this.rwClient.v2.reply(replyText, tweetId);
      
      // Track the API call
      apiTracker.logAPICall('twitter', 'reply', reply);
      
      logger.info('Reply posted successfully', { 
        tweetId: tweetId,
        replyId: reply.data.id,
        remainingCalls: apiTracker.getRemainingCalls('twitter', 'reply')
      });
      
      return reply;
    } catch (error) {
      logger.error('Error posting reply', { 
        error: error.message,
        code: error.code,
        status: error.status,
        data: error.data,
        headers: error.response?.headers
      });
      
      if (await this.handleRateLimit(error)) {
        return this.replyToTweet(tweetId, replyText);
      }
      throw error;
    }
  }
}

module.exports = new TwitterService(); 