require('dotenv').config();

console.log('Checking environment variables...');
console.log('TWITTER_API_KEY:', process.env.TWITTER_API_KEY ? 'Present' : 'Missing');
console.log('TWITTER_API_SECRET:', process.env.TWITTER_API_SECRET ? 'Present' : 'Missing');
console.log('TWITTER_ACCESS_TOKEN:', process.env.TWITTER_ACCESS_TOKEN ? 'Present' : 'Missing');
console.log('TWITTER_ACCESS_SECRET:', process.env.TWITTER_ACCESS_SECRET ? 'Present' : 'Missing');
console.log('TWITTER_BEARER_TOKEN:', process.env.TWITTER_BEARER_TOKEN ? 'Present' : 'Missing'); 