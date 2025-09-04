const openRouterService = require('./openrouter_api');
const logger = require('../utils/logger');
const refinementPrompts = require('../prompts/tweet_refinement');

class TweetRefiner {
  constructor() {
    this.model = 'deepseek/deepseek-prover-v2:free'; // Using the same model as configured in settings
  }

  async refineTweet(tweet) {
    try {
      const prompt = refinementPrompts.refineTweet.replace('{tweetText}', tweet.text);

      const refinedText = await openRouterService.generateReply({
        input: prompt,
        model: this.model,
        temperature: 0.7
      });

      return {
        ...tweet,
        refined_text: refinedText,
        refined_at: new Date().toISOString()
      };
    } catch (error) {
      logger.error('Error refining tweet', { 
        tweetId: tweet.id,
        error: error.message 
      });
      return tweet; // Return original tweet if refinement fails
    }
  }

  async refineTweetBatch(tweets) {
    try {
      logger.info('Starting batch refinement of tweets', { 
        count: tweets.length 
      });

      const refinedTweets = await Promise.all(
        tweets.map(tweet => this.refineTweet(tweet))
      );

      logger.info('Batch refinement completed', { 
        count: refinedTweets.length 
      });

      return refinedTweets;
    } catch (error) {
      logger.error('Error in batch refinement', { error: error.message });
      throw error;
    }
  }

  async analyzeTrends(tweets) {
    try {
      const prompt = refinementPrompts.analyzeTrends.replace(
        '{tweets}', 
        JSON.stringify(tweets.map(t => t.text))
      );

      const analysis = await openRouterService.generateReply({
        input: prompt,
        model: this.model,
        temperature: 0.5
      });

      return {
        analysis,
        analyzed_at: new Date().toISOString()
      };
    } catch (error) {
      logger.error('Error analyzing trends', { error: error.message });
      return null;
    }
  }
}

module.exports = new TweetRefiner(); 