const logger = require('../utils/logger');
const supabaseService = require('./supabase_client');
const tweetRefiner = require('./tweet_refiner');

class ReplyService {
  constructor(twitterApi, settings, openRouterService) {
    this.twitterApi = twitterApi;
    this.settings = settings;
    this.openRouterService = openRouterService;
    this.lastReplyTime = null;
    this.lastSearchTime = null;
    this.repliedTweets = new Set();
    this.userCooldowns = new Map();
    this.storedTweets = []; // Store filtered tweets for replies
    this.currentKeywordIndex = 0;
    this.isProcessing = false;
    this.currentCycle = null;
  }

  getNextKeyword() {
    const keyword = this.settings.reply.searchKeywords[this.currentKeywordIndex];
    // Move to next keyword, wrap around if needed
    this.currentKeywordIndex = (this.currentKeywordIndex + 1) % this.settings.reply.searchKeywords.length;
    return keyword;
  }

  isRetweet(tweet) {
    return tweet.text.startsWith('RT @');
  }

  isSpam(tweet) {
    // Check for common spam patterns
    const spamPatterns = [
      /https?:\/\/t\.co\/\w+/g, // Multiple shortened URLs
      /#カウシェ/, // Japanese spam hashtag
      /PR\s*https?:\/\/t\.co\/\w+/i, // PR links
      /buy now/i,
      /limited time/i,
      /discount/i,
      /sale/i
    ];
    
    return spamPatterns.some(pattern => pattern.test(tweet.text));
  }

  isEnglish(tweet) {
    // Simple check for English text (can be improved)
    const englishRegex = /^[a-zA-Z0-9\s.,!?@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]*$/;
    return englishRegex.test(tweet.text);
  }

  async filterTweets(tweets) {
    const now = Date.now();
    return tweets.filter(tweet => {
      if (!tweet || !tweet.public_metrics || !tweet.created_at) {
        return false;
      }

      // Skip retweets
      if (this.isRetweet(tweet)) {
        return false;
      }

      // Skip spam
      if (this.isSpam(tweet)) {
        return false;
      }

      // Prefer English tweets
      if (!this.isEnglish(tweet)) {
        return false;
      }

      // Check minimum likes
      if (tweet.public_metrics.like_count < this.settings.reply.minLikes) {
        return false;
      }

      // Check recency (24 hours)
      const tweetDate = new Date(tweet.created_at);
      const hoursSinceTweet = (now - tweetDate.getTime()) / (1000 * 60 * 60);
      if (hoursSinceTweet > 24) {
        return false;
      }

      // Check if already replied
      if (this.repliedTweets.has(tweet.id)) {
        return false;
      }

      // Check user cooldown
      const lastReplyTime = this.userCooldowns.get(tweet.author_id);
      if (lastReplyTime) {
        const hoursSinceLastReply = (now - lastReplyTime) / (1000 * 60 * 60);
        if (hoursSinceLastReply < this.settings.reply.cooldownHours) {
          return false;
        }
      }

      return true;
    });
  }

  selectTweetToReply(tweets) {
    if (!tweets || tweets.length === 0) {
      return null;
    }

    // Sort by engagement (likes + replies)
    const sortedTweets = tweets.sort((a, b) => {
      const aEngagement = a.public_metrics.like_count + a.public_metrics.reply_count;
      const bEngagement = b.public_metrics.like_count + b.public_metrics.reply_count;
      return bEngagement - aEngagement;
    });

    // Return the most engaging tweet
    return sortedTweets[0];
  }

  async generateReply(tweet) {
    try {
      return await this.openRouterService.generateReply({
        input: tweet.text,
        persona: 'Pavan',
        tone: 'friendly, helpful, freelance-dev AI',
        context: {
          topic: 'Shopify',
          expertise: 'e-commerce, web development, AI integration'
        }
      });
    } catch (error) {
      logger.error("Error generating AI reply:", error);
      return null;
    }
  }

  async searchAndStoreTweets() {
    if (this.isProcessing) {
      logger.info("Already processing, skipping this run");
      return;
    }

    this.isProcessing = true;
    try {
      // Clear any remaining stored tweets before new search
      this.storedTweets = [];
      
      // Get next keyword to search
      const keyword = this.getNextKeyword();
      logger.info(`Searching for tweets with keyword: ${keyword}`);

      // Step 1: Search for tweets with current keyword
      const tweets = await this.twitterApi.searchTweets(keyword, { max_results: 10 });

      if (!tweets || tweets.length === 0) {
        logger.info(`No tweets found for keyword: ${keyword}`);
        return;
      }

      // Step 2: Filter tweets
      const filteredTweets = await this.filterTweets(tweets);
      logger.info(`Found ${filteredTweets.length} potential tweets to store`, {
        keyword,
        totalTweets: tweets.length,
        filteredTweets: filteredTweets.length
      });

      // Step 3: Refine tweets using AI
      const refinedTweets = await tweetRefiner.refineTweetBatch(filteredTweets);
      logger.info('Tweets refined successfully', { 
        count: refinedTweets.length 
      });

      // Step 4: Store up to maxStoredTweets
      const tweetsToStore = refinedTweets.slice(0, this.settings.reply.maxStoredTweets);
      this.storedTweets = [...this.storedTweets, ...tweetsToStore];
      
      // Step 5: Store cycle and refined tweets in Supabase
      const cycleData = await supabaseService.storeTweetCycle({
        storedTweets: this.storedTweets
      });
      this.currentCycle = cycleData;

      await supabaseService.storeRefinedTweets(tweetsToStore, cycleData.id);

      // Step 6: Analyze trends from refined tweets
      const trendAnalysis = await tweetRefiner.analyzeTrends(tweetsToStore);
      if (trendAnalysis) {
        logger.info('Trend analysis completed', { 
          insights: trendAnalysis.analysis 
        });
      }
      
      logger.info(`Stored ${tweetsToStore.length} refined tweets for future replies`, {
        totalStored: this.storedTweets.length,
        schedule: {
          repliesPerDay: 4,
          daysCovered: 2,
          nextSearchIn: '4 days'
        }
      });

      this.lastSearchTime = Date.now();
    } catch (error) {
      logger.error("Error in search and store process:", error);
    } finally {
      this.isProcessing = false;
    }
  }

  async replyToStoredTweet() {
    if (this.isProcessing) {
      logger.info("Already processing a reply, skipping this run");
      return null;
    }

    this.isProcessing = true;
    try {
      // Check if we have any stored tweets
      if (this.storedTweets.length === 0) {
        logger.info("No stored tweets available for reply");
        return null;
      }

      // Step 1: Select a tweet to reply to
      const tweetToReply = this.selectTweetToReply(this.storedTweets);
      if (!tweetToReply) {
        logger.info("No suitable tweet selected for reply");
        return null;
      }

      // Step 2: Generate reply using refined content if available
      const replyText = await this.generateReply(tweetToReply);
      if (!replyText) {
        logger.info("Failed to generate reply text");
        return null;
      }

      // Step 3: Post reply
      const reply = await this.twitterApi.replyToTweet(tweetToReply.id, replyText);
      
      // Step 4: Update tracking and Supabase
      this.repliedTweets.add(tweetToReply.id);
      this.userCooldowns.set(tweetToReply.author_id, Date.now());
      this.lastReplyTime = Date.now();
      
      // Update cycle in Supabase
      if (this.currentCycle) {
        await supabaseService.updateTweetCycle(this.currentCycle.id, {
          replies_sent: this.currentCycle.replies_sent + 1
        });
      }

      // Remove the replied tweet from stored tweets
      this.storedTweets = this.storedTweets.filter(t => t.id !== tweetToReply.id);

      logger.info("Successfully replied to stored tweet", {
        tweetId: tweetToReply.id,
        replyId: reply.data.id,
        remainingStored: this.storedTweets.length
      });

      return reply;
    } catch (error) {
      logger.error("Error in reply process:", error);
      return null;
    } finally {
      this.isProcessing = false;
    }
  }
}

module.exports = ReplyService; 