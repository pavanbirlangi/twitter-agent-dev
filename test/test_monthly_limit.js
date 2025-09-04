const apiTracker = require('../utils/api_tracker');
const logger = require('../utils/logger');

async function testMonthlyLimit() {
  console.log('Testing monthly limit functionality...\n');

  // Simulate 90 API calls (90% of 100 limit)
  console.log('Simulating 90 API calls...');
  for (let i = 0; i < 90; i++) {
    apiTracker.logAPICall('twitter', 'tweets/search', {});
  }

  // Check usage after simulated calls
  const usageAfterCalls = apiTracker.getMonthlyUsage('twitter');
  console.log('\nMonthly Usage Stats after 90 calls:');
  console.log(`- Used: ${usageAfterCalls.used}`);
  console.log(`- Limit: ${usageAfterCalls.limit}`);
  console.log(`- Remaining: ${usageAfterCalls.remaining}`);
  console.log('- Halted Operations:');
  console.log(`  - Search: ${apiTracker.isOperationHalted('twitter', 'search')}`);
  console.log(`  - Reply: ${apiTracker.isOperationHalted('twitter', 'reply')}`);
  
  if (apiTracker.haltUntil) {
    console.log(`- Resume Date: ${apiTracker.haltUntil.toISOString()}`);
  }

  // Try different operations
  console.log('\nTesting different operations:');
  
  // 1. Try a search operation
  console.log('\n1. Attempting a search operation...');
  apiTracker.logAPICall('twitter', 'tweets/search', {});
  console.log(`- Search halted: ${apiTracker.isOperationHalted('twitter', 'search')}`);

  // 2. Try a reply operation
  console.log('\n2. Attempting a reply operation...');
  apiTracker.logAPICall('twitter', 'tweets/reply', {});
  console.log(`- Reply halted: ${apiTracker.isOperationHalted('twitter', 'reply')}`);

  // 3. Try a tweet creation operation
  console.log('\n3. Attempting a tweet creation operation...');
  apiTracker.logAPICall('twitter', 'tweets/create', {});
  console.log(`- Tweet creation halted: ${apiTracker.isOperationHalted('twitter', 'create')}`);

  // Check final status
  const finalUsage = apiTracker.getMonthlyUsage('twitter');
  console.log('\nFinal Monthly Usage Stats:');
  console.log(`- Used: ${finalUsage.used}`);
  console.log(`- Limit: ${finalUsage.limit}`);
  console.log(`- Remaining: ${finalUsage.remaining}`);
  console.log('- Halted Operations:');
  console.log(`  - Search: ${apiTracker.isOperationHalted('twitter', 'search')}`);
  console.log(`  - Reply: ${apiTracker.isOperationHalted('twitter', 'reply')}`);
  console.log(`  - Create: ${apiTracker.isOperationHalted('twitter', 'create')}`);
  
  if (apiTracker.haltUntil) {
    console.log(`- Resume Date: ${apiTracker.haltUntil.toISOString()}`);
  }
}

testMonthlyLimit().catch(console.error); 