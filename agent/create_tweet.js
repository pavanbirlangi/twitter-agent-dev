const openRouterService = require('../services/openrouter_api');
const twitterService = require('../services/twitter_api');
const logger = require('../utils/logger');
const settings = require('../config/settings');
const scheduler = require('../utils/scheduler');

class TweetCreator {
  constructor() {
    this.tweetsToday = 0;
    this.lastTweetTime = null;
  }

  async createAndPostTweet() {
    try {
      // Check rate limits
      if (!this.canTweet()) {
        logger.info('Tweet limit reached, saving as draft');
        return this.saveAsDraft();
      }

      // Generate tweet options
      const tweetOptions = await openRouterService.generateTweet();
      if (!tweetOptions.length) {
        throw new Error('No tweet options generated');
      }

      // Select the best tweet
      const tweet = await this.selectBestTweet(tweetOptions);
      
      // Post tweet
      const postedTweet = await twitterService.postTweet(tweet);
      
      // Update counters
      this.tweetsToday++;
      this.lastTweetTime = new Date();
      
      logger.info('Tweet created and posted successfully', {
        tweetId: postedTweet.data.id,
        tweetsToday: this.tweetsToday
      });

      return postedTweet;
    } catch (error) {
      logger.error('Error creating tweet', { error: error.message });
      throw error;
    }
  }

  canTweet() {
    // Check daily limit
    if (this.tweetsToday >= settings.tweet.maxTweetsPerDay) {
      return false;
    }

    // Check if enough time has passed since last tweet
    if (this.lastTweetTime) {
      const hoursSinceLastTweet = (new Date() - this.lastTweetTime) / (1000 * 60 * 60);
      if (hoursSinceLastTweet < 1) { // Minimum 1 hour between tweets
        return false;
      }
    }

    return true;
  }

  async saveAsDraft() {
    try {
      const tweetOptions = await openRouterService.generateTweet();
      if (!tweetOptions.length) {
        throw new Error('No tweet options generated for draft');
      }

      const tweet = await this.selectBestTweet(tweetOptions);
      logger.info('Tweet saved as draft', { content: tweet });
      return { status: 'draft', content: tweet };
    } catch (error) {
      logger.error('Error saving tweet as draft', { error: error.message });
      throw error;
    }
  }

  async selectBestTweet(tweetOptions) {
    if (!tweetOptions || tweetOptions.length === 0) {
      throw new Error('No tweet options provided');
    }

    try {
      // Clean the tweets first
      const cleanTweets = tweetOptions.map(tweet => 
        tweet
          .replace(/^\d+\.\s*/, '')
          .replace(/\d+\./g, '')
          .trim()
      );

      // Use Llama 4 Maverick to select the best tweet
      const selectedTweet = await openRouterService.selectBestTweet(cleanTweets);
      
      logger.info('Tweet selected by Llama 4 Maverick', {
        selectedTweet,
        totalOptions: cleanTweets.length
      });

      return selectedTweet;
    } catch (error) {
      logger.error('Error in tweet selection', { error: error.message });
      // Fallback to first tweet if selection fails
      return tweetOptions[0].replace(/^\d+\.\s*/, '').trim();
    }
  }

  start() {
    scheduler.scheduleTask(
      'createTweet',
      settings.tweet.frequency,
      () => this.createAndPostTweet()
    );
  }

  stop() {
    scheduler.stopTask('createTweet');
  }
}

module.exports = new TweetCreator(); 