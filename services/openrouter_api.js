const axios = require('axios');
const settings = require('../config/settings');
const logger = require('../utils/logger');
const fs = require('fs').promises;
const path = require('path');
const apiTracker = require('../utils/api_tracker');

class OpenRouterService {
  constructor() {
    this.apiKey = process.env.OPENROUTER_API_KEY;
    this.baseUrl = 'https://openrouter.ai/api/v1';
    this.headers = {
      'Authorization': `Bearer ${this.apiKey}`,
      'Content-Type': 'application/json',
      'HTTP-Referer': 'https://github.com/pavanbirlangi/twitter-agent',
      'X-Title': 'Twitter Agent'
    };
  }

  async readPromptFile(filename) {
    try {
      const filePath = path.join(__dirname, '../prompts', filename);
      return await fs.readFile(filePath, 'utf8');
    } catch (error) {
      logger.error('Error reading prompt file', { filename, error: error.message });
      throw error;
    }
  }

  async generateTweet() {
    try {
      const [aiProfile, tweetPrompt] = await Promise.all([
        this.readPromptFile('ai_profile.txt'),
        this.readPromptFile('tweet_prompt.txt')
      ]);

      // Extract styles and lengths from the prompt
      const lengths = [
        "Very short (0-50 chars)",
        "Short (51-100 chars)",
        "Medium (101-150 chars)",
        "Long (151-200 chars)",
        "Very long (201-280 chars)"
      ];

      // Randomly select one style and one length
      const selectedLength = lengths[Math.floor(Math.random() * lengths.length)];

      // Create a focused prompt with only the selected style and length
      const focusedPrompt = `
${tweetPrompt}

IMPORTANT: For this round, keep all tweets ${selectedLength}.
Ignore all other lengths.`;

      const prompt = `${aiProfile}\n\n${focusedPrompt}`;

      logger.info('Generating tweets with DeepSeek model', {
        length: selectedLength,
        model: settings.tweet.models.generation
      });

      const response = await this.callModel(prompt, settings.tweet.models.generation);
      return this.parseTweetOptions(response);
    } catch (error) {
      logger.error('Error generating tweet', { error: error.message });
      throw error;
    }
  }

  async generateReply(originalTweet) {
    try {
      const [aiProfile, replyPrompt] = await Promise.all([
        this.readPromptFile('ai_profile.txt'),
        this.readPromptFile('reply_prompt.txt')
      ]);

      const prompt = `${aiProfile}\n\nOriginal Tweet: ${originalTweet}\n\n${replyPrompt}`;

      const response = await this.callModel(prompt, settings.tweet.models[0]);
      return this.parseReply(response);
    } catch (error) {
      logger.error('Error generating reply', { error: error.message });
      throw error;
    }
  }

  async callModel(prompt, model) {
    try {
      logger.info('Making OpenRouter API call', { model });
      const response = await axios.post(
        `${this.baseUrl}/chat/completions`,
        {
          model,
          messages: [{ role: 'user', content: prompt }],
          temperature: settings.tweet.temperature
        },
        { headers: this.headers }
      );

      // Track the API call
      apiTracker.logAPICall('openrouter', 'chat/completions', response);

      // Log the raw response
      logger.info('Raw OpenRouter Response:', {
        model,
        response: response.data.choices[0].message.content
      });

      logger.info('OpenRouter API call successful', {
        model,
        remainingCalls: apiTracker.getRemainingCalls('openrouter', 'chat/completions')
      });

      return response.data.choices[0].message.content;
    } catch (error) {
      logger.error('Error calling OpenRouter API', { 
        model,
        error: error.response?.data || error.message,
        status: error.response?.status,
        headers: error.response?.headers
      });
      throw error;
    }
  }

  parseTweetOptions(response) {
    const options = [];
    const lines = response.split('\n');
    
    // Define tweet length categories
    const lengthCategories = [
      { min: 0, max: 50 },    // very short
      { min: 51, max: 100 },  // short
      { min: 101, max: 150 }, // medium
      { min: 151, max: 200 }, // long
      { min: 201, max: 280 }  // very long
    ];
    
    for (const line of lines) {
      // Skip empty lines or section markers
      if (!line.trim() || line.startsWith('---') || line.startsWith('Each tweet')) continue;

      // Remove all quotes from the line first
      let cleanLine = line.replace(/["']/g, '').trim();
      
      // Skip if empty or too long
      if (!cleanLine || cleanLine.length > 280) continue;
      
      // Only add tweet if it fits within one of the length categories
      const category = lengthCategories.find(cat => 
        cleanLine.length >= cat.min && cleanLine.length <= cat.max
      );
      
      if (category) {
        options.push(cleanLine);
      }
    }

    if (options.length === 0) {
      logger.error('No valid tweet options found in response', { response });
      throw new Error('No valid tweet options found in response');
    }

    // Log the parsed options for debugging
    logger.info('Parsed tweet options:', { options });

    return options;
  }

  parseReply(response) {
    const lines = response.split('\n');
    for (const line of lines) {
      if (line.startsWith('Reply:')) {
        return line.replace('Reply:', '').trim();
      }
    }
    throw new Error('No valid reply found in response');
  }

  async selectBestTweet(tweetOptions) {
    try {
      const prompt = `You are a viral tweet expert. Your task is to select the most engaging and viral-worthy tweet from the following options.
      
Tweet Options:
${tweetOptions.map((tweet, index) => `${index + 1}. ${tweet}`).join('\n')}

Instructions:
1. Analyze each tweet for viral potential
2. Consider engagement factors like:
   - Emotional impact
   - Curiosity value
   - Actionability
   - Uniqueness
   - Shareability
   - Humor
   - Simple language
3. Select the single best tweet that will:
   - Get the most impressions
   - Generate the most interactions
   - Have the highest chance of going viral
4. Return ONLY the selected tweet text, nothing else

Selected Tweet:`;

      logger.info('Selecting best tweet with Llama 4 Maverick', {
        model: settings.tweet.models.selection,
        optionsCount: tweetOptions.length
      });

      const response = await this.callModel(prompt, settings.tweet.models.selection);
      
      // Extract the selected tweet from the response
      const selectedTweet = response.trim();
      
      // Verify the selected tweet is one of our options
      const isValidSelection = tweetOptions.some(tweet => 
        selectedTweet.toLowerCase() === tweet.toLowerCase()
      );

      if (!isValidSelection) {
        logger.warn('Selected tweet not found in options, using first tweet');
        return tweetOptions[0];
      }

      logger.info('Tweet selected by Llama 4 Maverick', {
        selectedTweet,
        totalOptions: tweetOptions.length
      });

      return selectedTweet;
    } catch (error) {
      logger.error('Error selecting best tweet with Llama 4 Maverick', { error: error.message });
      // Fallback to first tweet if selection fails
      return tweetOptions[0];
    }
  }
}

module.exports = new OpenRouterService(); 