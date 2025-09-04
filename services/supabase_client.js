const { createClient } = require('@supabase/supabase-js');
const settings = require('../config/settings');
const logger = require('../utils/logger');

class SupabaseService {
  constructor() {
    this.useMockData = process.env.NODE_ENV === 'development';
    
    if (!this.useMockData) {
      if (!process.env.SUPABASE_URL || !process.env.SUPABASE_KEY) {
        throw new Error('Supabase credentials are required in production mode');
      }
      
      this.client = createClient(
        process.env.SUPABASE_URL,
        process.env.SUPABASE_KEY
      );
    } else {
      logger.info('Using mock data for Supabase in development mode');
      this.mockData = {
        tweetCycles: [],
        refinedTweets: []
      };
    }
  }

  async logTweet(tweetData) {
    try {
      const { data, error } = await this.client
        .from('tweet_logs')
        .insert({
          tweet_id: tweetData.id,
          content: tweetData.text,
          created_at: new Date().toISOString(),
          metrics: tweetData.public_metrics || {}
        });

      if (error) throw error;
      logger.info('Tweet logged successfully', { tweetId: tweetData.id });
      return data;
    } catch (error) {
      logger.error('Error logging tweet', { error: error.message });
      throw error;
    }
  }

  async logReply(replyData) {
    try {
      const { data, error } = await this.client
        .from('reply_logs')
        .insert({
          reply_id: replyData.id,
          tweet_id: replyData.in_reply_to_tweet_id,
          content: replyData.text,
          created_at: new Date().toISOString(),
          metrics: replyData.public_metrics || {}
        });

      if (error) throw error;
      logger.info('Reply logged successfully', { 
        replyId: replyData.id,
        tweetId: replyData.in_reply_to_tweet_id
      });
      return data;
    } catch (error) {
      logger.error('Error logging reply', { error: error.message });
      throw error;
    }
  }

  async checkRecentReplies(userId) {
    try {
      const { data, error } = await this.client
        .from('reply_logs')
        .select('created_at')
        .eq('user_id', userId)
        .order('created_at', { ascending: false })
        .limit(1);

      if (error) throw error;
      return data[0];
    } catch (error) {
      logger.error('Error checking recent replies', { error: error.message });
      throw error;
    }
  }

  async saveDraft(content, type = 'tweet') {
    try {
      const { data, error } = await this.client
        .from('drafts')
        .insert({
          content,
          type,
          created_at: new Date().toISOString()
        });

      if (error) throw error;
      logger.info('Draft saved successfully', { type });
      return data;
    } catch (error) {
      logger.error('Error saving draft', { error: error.message });
      throw error;
    }
  }

  async getDrafts(type = 'tweet', limit = 5) {
    try {
      const { data, error } = await this.client
        .from('drafts')
        .select('*')
        .eq('type', type)
        .order('created_at', { ascending: false })
        .limit(limit);

      if (error) throw error;
      return data;
    } catch (error) {
      logger.error('Error fetching drafts', { error: error.message });
      throw error;
    }
  }

  async storeTweetCycle(cycleData) {
    if (this.useMockData) {
      const mockCycle = {
        id: `mock-cycle-${Date.now()}`,
        cycle_start: new Date().toISOString(),
        stored_tweets: cycleData.storedTweets || [],
        replies_sent: 0,
        status: 'active',
        next_search_date: new Date(Date.now() + 4 * 24 * 60 * 60 * 1000).toISOString(),
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      };
      this.mockData.tweetCycles.push(mockCycle);
      logger.info('Mock tweet cycle stored successfully', { cycleId: mockCycle.id });
      return mockCycle;
    }

    try {
      const { data, error } = await this.client
        .from('tweet_cycles')
        .insert({
          cycle_start: new Date().toISOString(),
          stored_tweets: cycleData.storedTweets || [],
          replies_sent: 0,
          status: 'active',
          next_search_date: new Date(Date.now() + 4 * 24 * 60 * 60 * 1000).toISOString()
        })
        .select();

      if (error) throw error;
      logger.info('Tweet cycle stored successfully', { cycleId: data[0].id });
      return data[0];
    } catch (error) {
      logger.error('Error storing tweet cycle', { error: error.message });
      throw error;
    }
  }

  async updateTweetCycle(cycleId, updateData) {
    if (this.useMockData) {
      const cycleIndex = this.mockData.tweetCycles.findIndex(c => c.id === cycleId);
      if (cycleIndex === -1) {
        throw new Error('Cycle not found');
      }
      this.mockData.tweetCycles[cycleIndex] = {
        ...this.mockData.tweetCycles[cycleIndex],
        ...updateData,
        updated_at: new Date().toISOString()
      };
      logger.info('Mock tweet cycle updated successfully', { cycleId });
      return this.mockData.tweetCycles[cycleIndex];
    }

    try {
      const { data, error } = await this.client
        .from('tweet_cycles')
        .update(updateData)
        .eq('id', cycleId);

      if (error) throw error;
      logger.info('Tweet cycle updated successfully', { cycleId });
      return data[0];
    } catch (error) {
      logger.error('Error updating tweet cycle', { error: error.message });
      throw error;
    }
  }

  async storeRefinedTweets(tweets, cycleId) {
    if (this.useMockData) {
      const mockRefinedTweets = tweets.map(tweet => ({
        id: `mock-refined-${Date.now()}-${tweet.id}`,
        original_tweet_id: tweet.id,
        original_content: tweet.text,
        refined_content: tweet.refined_text,
        cycle_id: cycleId,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      }));
      this.mockData.refinedTweets.push(...mockRefinedTweets);
      logger.info('Mock refined tweets stored successfully', { 
        count: mockRefinedTweets.length,
        cycleId 
      });
      return mockRefinedTweets;
    }

    try {
      const refinedTweets = tweets.map(tweet => ({
        original_tweet_id: tweet.id,
        original_content: tweet.text,
        refined_content: tweet.refined_text,
        cycle_id: cycleId,
        created_at: new Date().toISOString()
      }));

      const { data, error } = await this.client
        .from('refined_tweets')
        .insert(refinedTweets);

      if (error) throw error;
      logger.info('Refined tweets stored successfully', { 
        count: refinedTweets.length,
        cycleId 
      });
      return data;
    } catch (error) {
      logger.error('Error storing refined tweets', { error: error.message });
      throw error;
    }
  }

  async getCurrentCycle() {
    if (this.useMockData) {
      const activeCycle = this.mockData.tweetCycles
        .filter(c => c.status === 'active')
        .sort((a, b) => new Date(b.created_at) - new Date(a.created_at))[0];
      return activeCycle || null;
    }

    try {
      const { data, error } = await this.client
        .from('tweet_cycles')
        .select('*')
        .eq('status', 'active')
        .order('created_at', { ascending: false })
        .limit(1);

      if (error) throw error;
      return data[0];
    } catch (error) {
      logger.error('Error getting current cycle', { error: error.message });
      throw error;
    }
  }
}

module.exports = new SupabaseService(); 