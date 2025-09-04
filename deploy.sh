#!/bin/bash

# Update system
sudo yum update -y

# Install Node.js and npm
curl -o- https://raw.githubusercontent.com/nvm-sh/nvm/v0.39.0/install.sh | bash
. ~/.nvm/nvm.sh
nvm install 16

# Install PM2 globally
npm install -g pm2

# Create app directory
mkdir -p ~/twitter-agent
cd ~/twitter-agent

# Copy application files
# Note: You'll need to manually copy your files here or use git clone

# Install dependencies
npm install

# Create .env file
cat > .env << EOL
TWITTER_API_KEY=your_twitter_api_key
TWITTER_API_SECRET=your_twitter_api_secret
TWITTER_ACCESS_TOKEN=your_twitter_access_token
TWITTER_ACCESS_SECRET=your_twitter_access_secret
OPENROUTER_API_KEY=your_openrouter_api_key
SUPABASE_URL=your_supabase_url
SUPABASE_SERVICE_ROLE_KEY=your_supabase_key
EOL

# Start the application with PM2
pm2 start index.js --name twitter-agent

# Setup PM2 to start on system boot
pm2 startup
pm2 save

# Setup log rotation
pm2 install pm2-logrotate
pm2 set pm2-logrotate:max_size 10M
pm2 set pm2-logrotate:retain 7

echo "Deployment completed! Check logs with: pm2 logs twitter-agent" 