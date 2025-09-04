const cron = require('node-cron');
const settings = require('../config/settings');
const logger = require('./logger');

class Scheduler {
  constructor() {
    this.tasks = new Map();
  }

  parseFrequency(frequency) {
    // Convert human-readable frequency to cron expression
    const frequencyMap = {
      '1m': '* * * * *',
      '5m': '*/5 * * * *',
      '15m': '*/15 * * * *',
      '30m': '*/30 * * * *',
      '1h': '0 * * * *',
      '4h': '0 */4 * * *',
      '1d': '0 0 * * *'
    };

    return frequencyMap[frequency] || frequency;
  }

  scheduleTask(name, frequency, task) {
    try {
      const cronExpression = this.parseFrequency(frequency);
      
      if (this.tasks.has(name)) {
        this.tasks.get(name).stop();
      }

      const scheduledTask = cron.schedule(cronExpression, async () => {
        try {
          logger.info(`Running scheduled task: ${name}`);
          await task();
        } catch (error) {
          logger.error(`Error in scheduled task ${name}`, { error: error.message });
        }
      });

      this.tasks.set(name, scheduledTask);
      logger.info(`Scheduled task ${name} with frequency ${frequency}`);
    } catch (error) {
      logger.error(`Error scheduling task ${name}`, { error: error.message });
      throw error;
    }
  }

  stopTask(name) {
    if (this.tasks.has(name)) {
      this.tasks.get(name).stop();
      this.tasks.delete(name);
      logger.info(`Stopped task: ${name}`);
    }
  }

  stopAllTasks() {
    for (const [name, task] of this.tasks) {
      task.stop();
      logger.info(`Stopped task: ${name}`);
    }
    this.tasks.clear();
  }
}

module.exports = new Scheduler(); 