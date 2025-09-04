# Twitter Agent

An AI-powered Twitter agent that automatically creates and replies to tweets based on users expertise and communication style.

## Features

- **Automated Tweeting**: Generates and posts tweets at configurable intervals
- **Smart Replies**: Searches for relevant tweets and generates contextual replies
- **Rate Limiting**: Respects Twitter API and OpenRouter rate limits
- **Persistent Storage**: Logs all activities in Supabase
- **Configurable Behavior**: Easy to adjust tweet frequency and content focus
- **Prompt-Based**: AI instructions stored in external files for easy updates

## Prerequisites

- Node.js (v14 or higher)
- Twitter API v2 credentials
- OpenRouter API key
- Supabase account

## Installation

1. Clone the repository:
```bash
git clone https://github.com/pavanbirlangi/twitter-agent-dev.git
cd twitter-agent
```

2. Install dependencies:
```bash
npm install
```

3. Copy the environment template:
```bash
cp config/env.example .env
```

4. Update the `.env` file with your credentials:
- Twitter API credentials
- OpenRouter API key
- Supabase credentials

## Configuration

### Tweet Settings
Edit `config/settings.js` to configure:
- Tweet frequency
- Maximum tweets per day
- AI models to use
- Temperature settings

### Reply Settings
Edit `config/settings.js` to configure:
- Reply frequency
- Search keywords
- Minimum likes threshold
- Maximum replies per day
- User cooldown period

### AI Profile
Edit `prompts/ai_profile.txt` to define:
- Communication style
- Expertise areas
- Views and beliefs
- Behavior patterns

### Tweet Generation
Edit `prompts/tweet_prompt.txt` to adjust:
- Tweet types to generate
- Content guidelines
- Format requirements

### Reply Generation
Edit `prompts/reply_prompt.txt` to adjust:
- Reply types
- Response guidelines
- Format requirements

## Usage

### Running the Agent

Start the agent:
```bash
node index.js
```

### Manual Testing

To test tweet generation:
```bash
node -e "require('./agent/create_tweet').createAndPostTweet()"
```

To test reply generation:
```bash
node -e "require('./agent/reply_tweet').findAndReply()"
```

### Running with PM2 (Production)

Install PM2:
```bash
npm install -g pm2
```

Start the agent with PM2:
```bash
pm2 start index.js --name twitter-agent
```

View logs:
```bash
pm2 logs twitter-agent
```

## Project Structure

```
twitter-agent/
├── agent/
│   ├── create_tweet.js    # Tweet creation agent
│   ├── reply_tweet.js     # Reply generation agent
│
├── services/
│   ├── twitter_api.js     # Twitter API client
│   ├── openrouter_api.js  # OpenRouter API client
│   ├── supabase_client.js # Supabase client
│
├── prompts/
│   ├── ai_profile.txt     # AI personality definition
│   ├── tweet_prompt.txt   # Tweet generation instructions
│   ├── reply_prompt.txt   # Reply generation instructions
│
├── config/
│   ├── settings.js        # Configuration settings
│   ├── env.example        # Environment template
│
├── utils/
│   ├── logger.js          # Logging utility
│   ├── scheduler.js       # Task scheduling
│
├── index.js               # Main entry point
└── README.md              # Documentation
```

## Database Schema

The agent uses the following Supabase tables:

### tweet_logs
- tweet_id (string)
- content (text)
- created_at (timestamp)
- metrics (jsonb)

### reply_logs
- reply_id (string)
- tweet_id (string)
- user_id (string)
- content (text)
- created_at (timestamp)
- metrics (jsonb)

### drafts
- content (text)
- type (string)
- created_at (timestamp)

## Contributing

1. Fork the repository
2. Create a feature branch
3. Commit your changes
4. Push to the branch
5. Create a Pull Request

## License

MIT License - See LICENSE file for details 
