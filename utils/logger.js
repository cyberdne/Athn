const fs = require('fs');
const path = require('path');
const { Telegram } = require('telegraf');
const config = require('../config');
const { settings } = require('../database');

// Create logs directory if it doesn't exist
const logsDir = path.join(config.dataDir, 'logs');
if (!fs.existsSync(logsDir)) {
    fs.mkdirSync(logsDir, { recursive: true });
}

// Initialize Telegram client for sending log messages
const telegram = new Telegram(config.token);

// Log levels
const LOG_LEVELS = {
    DEBUG: 0,
    INFO: 1,
    WARN: 2,
    ERROR: 3,
    CRITICAL: 4
};

// Current log level
let currentLogLevel = LOG_LEVELS.INFO;

// Get timestamp for logs
const getTimestamp = () => {
    const now = new Date();
    return now.toISOString();
};

// Format log entry
const formatLogEntry = (level, message, details) => {
    const timestamp = getTimestamp();
    let formattedMessage = `[${timestamp}] [${level}] ${message}`;
    
    if (details) {
        if (typeof details === 'object') {
            try {
                formattedMessage += `\n${JSON.stringify(details, null, 2)}`;
            } catch (e) {
                formattedMessage += `\n${details}`;
            }
        } else {
            formattedMessage += `\n${details}`;
        }
    }
    
    return formattedMessage;
};

// Write log to file
const writeToFile = (level, message, details) => {
    const today = new Date().toISOString().split('T')[0];
    const logFile = path.join(logsDir, `${today}.log`);
    
    const logEntry = formatLogEntry(level, message, details) + '\n';
    
    try {
        fs.appendFileSync(logFile, logEntry);
    } catch (error) {
        console.error('Failed to write to log file:', error);
    }
};

// Send log to Telegram channel if configured
const sendToTelegram = async (level, message, details) => {
    const botSettings = settings.get();
    const logChannel = botSettings.logChannel;
    
    if (!logChannel) return;
    
    // Only send WARN, ERROR and CRITICAL logs to Telegram
    if (LOG_LEVELS[level] < LOG_LEVELS.WARN) return;
    
    try {
        const logEmoji = level === 'ERROR' ? '🔴' : level === 'WARN' ? '🟡' : '🟣';
        let telegramMessage = `${logEmoji} <b>${level}</b>\n`;
        telegramMessage += `<pre>${message}</pre>`;
        
        if (details) {
            if (typeof details === 'object') {
                try {
                    telegramMessage += `\n<pre>${JSON.stringify(details, null, 2)}</pre>`;
                } catch (e) {
                    telegramMessage += `\n<pre>${details}</pre>`;
                }
            } else {
                telegramMessage += `\n<pre>${details}</pre>`;
            }
        }
        
        await telegram.sendMessage(logChannel, telegramMessage, { parse_mode: 'HTML' });
    } catch (error) {
        console.error('Failed to send log to Telegram:', error);
    }
};

// Logger methods
const logger = {
    setLogLevel: (level) => {
        if (LOG_LEVELS[level] !== undefined) {
            currentLogLevel = LOG_LEVELS[level];
        }
    },
    
    debug: (message, details) => {
        if (currentLogLevel <= LOG_LEVELS.DEBUG) {
            console.log(`[DEBUG] ${message}`);
            writeToFile('DEBUG', message, details);
        }
    },
    
    info: (message, details) => {
        if (currentLogLevel <= LOG_LEVELS.INFO) {
            console.log(`[INFO] ${message}`);
            writeToFile('INFO', message, details);
        }
    },
    
    warn: (message, details) => {
        if (currentLogLevel <= LOG_LEVELS.WARN) {
            console.warn(`[WARN] ${message}`);
            writeToFile('WARN', message, details);
            sendToTelegram('WARN', message, details);
        }
    },
    
    error: (message, details) => {
        if (currentLogLevel <= LOG_LEVELS.ERROR) {
            console.error(`[ERROR] ${message}`);
            writeToFile('ERROR', message, details);
            sendToTelegram('ERROR', message, details);
        }
    },
    
    critical: (message, details) => {
        if (currentLogLevel <= LOG_LEVELS.CRITICAL) {
            console.error(`[CRITICAL] ${message}`);
            writeToFile('CRITICAL', message, details);
            sendToTelegram('CRITICAL', message, details);
        }
    }
};

module.exports = logger;
