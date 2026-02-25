const fs = require('fs');
const path = require('path');

// Ensure logs directory exists
const logsDir = path.join(__dirname, '../logs');
if (!fs.existsSync(logsDir)) {
  fs.mkdirSync(logsDir, { recursive: true });
}

const logFilePath = path.join(logsDir, 'app.log');
const errorLogFilePath = path.join(logsDir, 'error.log');

class Logger {
  formatMessage(level, message) {
    const timestamp = new Date().toISOString();
    return `[${timestamp}] [${level}] ${message}\n`;
  }

  writeToFile(filePath, message) {
    fs.appendFileSync(filePath, message, 'utf8');
  }

  info(message) {
    const formattedMessage = this.formatMessage('INFO', message);
    console.log(`ℹ️  ${message}`);
    this.writeToFile(logFilePath, formattedMessage);
  }

  error(message) {
    const formattedMessage = this.formatMessage('ERROR', message);
    console.error(`❌ ${message}`);
    this.writeToFile(errorLogFilePath, formattedMessage);
    this.writeToFile(logFilePath, formattedMessage);
  }

  warn(message) {
    const formattedMessage = this.formatMessage('WARN', message);
    console.warn(`⚠️  ${message}`);
    this.writeToFile(logFilePath, formattedMessage);
  }

  success(message) {
    const formattedMessage = this.formatMessage('SUCCESS', message);
    console.log(`✅ ${message}`);
    this.writeToFile(logFilePath, formattedMessage);
  }
}

module.exports = new Logger();
