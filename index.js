const { Telegraf } = require('telegraf');
const fs = require('fs');
const path = require('path');
const config = require('./config');
const database = require('./database');
const logger = require('./utils/logger');
const backup = require('./utils/backup');
const report = require('./utils/report');
const userbot = require('./utils/userbot');

// Setup handlers
const setupOwnerHandlers = require('./handlers/ownerHandlers');
const setupUserHandlers = require('./handlers/userHandler');
const setupCallbackHandlers = require('./handlers/callbackHandler');

// Initialize bot
const bot = new Telegraf(config.token);

// Setup handlers
setupOwnerHandlers(bot);
setupUserHandlers(bot);
setupCallbackHandlers(bot);

// Error handling global
bot.catch((err, ctx) => {
    logger.error(`Error in bot update ${ctx.updateType}:`, err);
});

// === LOG INFO SEBELUM START (Agar tidak dikira error saat loading) ===
logger.info('Initializing system & connecting to Telegram...');

// Start bot
bot.launch({ dropPendingUpdates: true }) // Opsi ini mencegah spam chat lama saat bot nyala
    .then(() => {
        logger.info('Bot started successfully & Active!');
        
        // Schedule auto backup if enabled
        const botSettings = database.settings.get();
        if (botSettings.autoBackup) {
            setInterval(async () => {
                try {
                    await backup.createBackup();
                } catch (error) {
                    logger.error('Auto backup failed:', error);
                }
            }, config.autoBackupInterval);
        }
        
        // Schedule auto clear cache if enabled
        if (botSettings.autoClearCache) {
            setInterval(async () => {
                try {
                    // Clear logs older than 7 days
                    const logsDir = path.join(config.dataDir, 'logs');
                    if (fs.existsSync(logsDir)) {
                        const files = fs.readdirSync(logsDir);
                        const now = new Date();
                        
                        for (const file of files) {
                            const filePath = path.join(logsDir, file);
                            const stats = fs.statSync(filePath);
                            const fileDate = new Date(stats.mtime);
                            const diffDays = (now - fileDate) / (1000 * 60 * 60 * 24);
                            
                            if (diffDays > 7) {
                                fs.unlinkSync(filePath);
                                logger.debug(`Deleted old log file: ${file}`);
                            }
                        }
                    }
                    
                    // Clear temporary files
                    const tempDir = path.join(config.dataDir, 'temp');
                    if (fs.existsSync(tempDir)) {
                        const files = fs.readdirSync(tempDir);
                        
                        for (const file of files) {
                            const filePath = path.join(tempDir, file);
                            fs.unlinkSync(filePath);
                        }
                    }
                    
                    logger.info('Auto cache clear completed');
                } catch (error) {
                    logger.error('Auto cache clear failed:', error);
                }
            }, config.autoClearCacheInterval);
        }
        
        // Schedule daily/weekly reports
        setInterval(async () => {
            try {
                // Check if it's time for a weekly report (Sunday)
                const now = new Date();
                if (now.getDay() === 0) { // Sunday
                    await report.generateWeeklyReport();
                } else {
                    await report.generateDailyReport();
                }
            } catch (error) {
                logger.error('Scheduled report generation failed:', error);
            }
        }, config.reportInterval);
    })
    .catch(err => {
        logger.critical('Failed to start bot (Check Internet/Token):', err);
    });

// Handle graceful shutdown
process.once('SIGINT', () => shutdown());
process.once('SIGTERM', () => shutdown());

async function shutdown() {
    logger.info('Shutting down bot...');
    
    // Disconnect all userbots
    try {
        await userbot.disconnectAll();
    } catch (error) {
        logger.error('Error disconnecting userbots:', error);
    }
    
    // Create backup before shutdown
    try {
        await backup.createBackup();
    } catch (error) {
        logger.error('Shutdown backup failed:', error);
    }
    
    // Stop bot
    try {
        bot.stop('SIGINT');
    } catch (e) {
        // Ignore error if bot already stopped
    }
    
    logger.info('Shutdown complete');
    process.exit(0); // PENTING: Force stop process di Termux
}

// Setup Connection Monitor
// NOTE: Logika diubah hanya untuk MONITORING.
// Telegraf menghandle reconnect secara internal, tidak perlu manual launch.
let isConnected = true;

setInterval(async () => {
    try {
        // Ping test to Telegram API
        await bot.telegram.getMe();
        
        if (!isConnected) {
            logger.info('Connection restored: Bot is back online');
            isConnected = true;
        }
    } catch (error) {
        if (isConnected) {
            logger.warn('Connection unstable: Bot unreachable from Telegram API', error.message);
            isConnected = false;
        }
        // Jangan lakukan bot.launch() disini, biarkan Telegraf retry sendiri
    }
}, 30000);
