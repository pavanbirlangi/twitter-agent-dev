const openRouterService = require('../services/openrouter_api');
const twitterService = require('../services/twitter_api');
const logger = require('../utils/logger');
const settings = require('../config/settings');
const scheduler = require('../utils/scheduler');
const ReplyService = require('../services/reply_service');

class ReplyEngine {
  constructor() {
    this.repliesToday = 0;
    this.repliedUsers = new Set();
    this.replyService = new ReplyService(twitterService, settings, openRouterService);
    this.isProcessing = false;
  }

  async findAndReply() {
    if (this.isProcessing) {
      logger.info('Already processing a reply, skipping this run');
      return;
    }

    this.isProcessing = true;
    try {
      const now = Date.now();
      const lastSearchTime = this.replyService.lastSearchTime || 0;
      const searchInterval = 4 * 24 * 60 * 60 * 1000; // 4 days in milliseconds
      const daysSinceLastSearch = Math.floor((now - lastSearchTime) / (24 * 60 * 60 * 1000));
      
      // Check if it's time to search for new tweets (every 4 days)
      if (daysSinceLastSearch >= 4) {
        logger.info('Time to search for new tweets', {
          daysSinceLastSearch,
          storedTweets: this.replyService.storedTweets.length
        });
        await this.replyService.searchAndStoreTweets();
      } else if (daysSinceLastSearch >= 2) {
        // After 2 days of replies, we're in the rest period
        logger.info('Rest period - no replies until next search', {
          daysSinceLastSearch,
          daysUntilNextSearch: 4 - daysSinceLastSearch
        });
        return;
      }

      // Check rate limits
      if (!this.canReply()) {
        logger.info('Reply limit reached for today');
        return;
      }

      // Try to reply to a stored tweet
      const reply = await this.replyService.replyToStoredTweet();
      
      if (reply) {
        // Update counters
        this.repliesToday++;
        this.repliedUsers.add(reply.data.author_id);
        
        logger.info('Reply posted successfully', {
          tweetId: reply.data.in_reply_to_tweet_id,
          replyId: reply.data.id,
          repliesToday: this.repliesToday,
          remainingStored: this.replyService.storedTweets.length,
          daysSinceLastSearch
        });
      } else {
        logger.info('No suitable tweet found to reply to', {
          storedTweets: this.replyService.storedTweets.length,
          daysSinceLastSearch
        });
      }
    } catch (error) {
      logger.error('Error in findAndReply', { error: error.message });
      throw error;
    } finally {
      this.isProcessing = false;
    }
  }

  canReply() {
    return this.repliesToday < settings.reply.maxRepliesPerDay;
  }

  start() {
    // Schedule reply task every 6 hours
    scheduler.scheduleTask(
      'findAndReply',
      settings.reply.replyFrequency,
      () => this.findAndReply()
    );
  }

  stop() {
    scheduler.stopTask('findAndReply');
  }
}

module.exports = new ReplyEngine(); 