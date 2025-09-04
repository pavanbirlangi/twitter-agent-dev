const winston = require('winston');
const path = require('path');

const logLevel = process.env.LOG_LEVEL || 'info';
const logFilePath = process.env.LOG_FILE_PATH || path.join(__dirname, '../logs/twitter-agent.log');

// Create logs directory if it doesn't exist
const logsDir = path.dirname(logFilePath);
require('fs').mkdirSync(logsDir, { recursive: true });

const logger = winston.createLogger({
  level: logLevel,
  format: winston.format.combine(
    winston.format.timestamp(),
    winston.format.json()
  ),
  transports: [
    new winston.transports.File({ 
      filename: logFilePath,
      maxsize: 5242880, // 5MB
      maxFiles: 5
    }),
    new winston.transports.Console({
      format: winston.format.combine(
        winston.format.colorize(),
        winston.format.simple()
      )
    })
  ]
});

// Add request ID to logs if available
logger.addContext = function(context) {
  return {
    info: (message, meta) => logger.info(message, { ...meta, ...context }),
    error: (message, meta) => logger.error(message, { ...meta, ...context }),
    warn: (message, meta) => logger.warn(message, { ...meta, ...context }),
    debug: (message, meta) => logger.debug(message, { ...meta, ...context })
  };
};

module.exports = logger; 