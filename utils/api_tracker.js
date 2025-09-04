const logger = require('./logger');
const settings = require('../config/settings');

class APITracker {
  constructor() {
    this.calls = new Map();
    this.rateLimits = new Map();
    this.monthlyUsage = new Map();
    this.monthlyLimits = {
      'twitter': 100 // Monthly limit for Twitter API
    };
    // Track halted operations separately
    this.haltedOperations = {
      twitter: {
        search: false,
        reply: false,
        create: false
      }
    };
    this.haltUntil = null;
  }

  isOperationEnabled(operation) {
    return settings.operations[operation] === true;
  }

  logAPICall(service, endpoint, response) {
    const timestamp = Date.now();
    const callKey = `${service}:${endpoint}`;
    
    // Track the call
    if (!this.calls.has(callKey)) {
      this.calls.set(callKey, []);
    }
    this.calls.get(callKey).push(timestamp);

    // Track monthly usage - increase by 10 for search and reply operations
    const monthKey = `${service}:${new Date().getFullYear()}-${new Date().getMonth() + 1}`;
    if (!this.monthlyUsage.has(monthKey)) {
      this.monthlyUsage.set(monthKey, 0);
    }
    
    // Increase count by 10 for search and reply operations
    const increment = (endpoint.includes('search') || endpoint.includes('reply')) ? 10 : 1;
    this.monthlyUsage.set(monthKey, this.monthlyUsage.get(monthKey) + increment);

    // Check monthly limits
    const monthlyUsage = this.monthlyUsage.get(monthKey);
    const monthlyLimit = this.monthlyLimits[service];
    
    if (monthlyUsage >= monthlyLimit * 0.9) { // 90% threshold
      // Only halt search and reply operations
      if (service === 'twitter' && (endpoint.includes('search') || endpoint.includes('reply'))) {
        this.haltedOperations[service].search = true;
        this.haltedOperations[service].reply = true;
        // Set halt until the first day of next month
        const today = new Date();
        this.haltUntil = new Date(today.getFullYear(), today.getMonth() + 1, 1);
        
        logger.warn('Monthly API usage at 90% - Halting search and reply operations', {
          service,
          monthlyUsage,
          monthlyLimit,
          resumeDate: this.haltUntil,
          haltedOperations: ['search', 'reply']
        });
      }
    }

    // Track rate limits from response headers
    if (response?.headers) {
      const limits = {
        limit: response.headers['x-rate-limit-limit'],
        remaining: response.headers['x-rate-limit-remaining'],
        reset: response.headers['x-rate-limit-reset']
      };
      
      if (limits.limit) {
        this.rateLimits.set(callKey, limits);
        
        logger.info('API Rate Limits', {
          service,
          endpoint,
          ...limits,
          timestamp
        });
      }
    }

    logger.info('API Call', {
      service,
      endpoint,
      timestamp,
      totalCalls: this.calls.get(callKey).length,
      monthlyUsage,
      monthlyLimit
    });
  }

  isOperationHalted(service, operation) {
    // First check if operation is enabled in settings
    if (!this.isOperationEnabled(operation)) {
      logger.info(`Operation ${operation} is disabled in settings`);
      return true;
    }

    if (!this.haltedOperations[service]) return false;
    if (!this.haltedOperations[service][operation]) return false;
    
    // Check if halt period is over
    if (this.haltUntil && new Date() >= this.haltUntil) {
      // Reset all halted operations
      Object.keys(this.haltedOperations[service]).forEach(op => {
        this.haltedOperations[service][op] = false;
      });
      this.haltUntil = null;
      // Reset monthly usage for the service
      const monthKey = `${service}:${new Date().getFullYear()}-${new Date().getMonth() + 1}`;
      this.monthlyUsage.set(monthKey, 0);
      return false;
    }
    
    return this.haltedOperations[service][operation];
  }

  getRemainingCalls(service, endpoint) {
    const callKey = `${service}:${endpoint}`;
    const limits = this.rateLimits.get(callKey);
    return limits ? limits.remaining : null;
  }

  getResetTime(service, endpoint) {
    const callKey = `${service}:${endpoint}`;
    const limits = this.rateLimits.get(callKey);
    return limits ? limits.reset : null;
  }

  getMonthlyUsage(service) {
    const monthKey = `${service}:${new Date().getFullYear()}-${new Date().getMonth() + 1}`;
    return {
      used: this.monthlyUsage.get(monthKey) || 0,
      limit: this.monthlyLimits[service],
      remaining: this.monthlyLimits[service] - (this.monthlyUsage.get(monthKey) || 0),
      haltedOperations: this.haltedOperations[service]
    };
  }

  clearOldCalls() {
    const oneHourAgo = Date.now() - (60 * 60 * 1000);
    for (const [key, calls] of this.calls.entries()) {
      this.calls.set(key, calls.filter(timestamp => timestamp > oneHourAgo));
    }
  }
}

module.exports = new APITracker(); 