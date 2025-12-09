module.exports = {
    token: process.env.BOT_TOKEN || '8157595163:AAHwBEChPl9uHcWqzvCdUw1lQsR0VSFKX8Y',
    owner: process.env.OWNER_ID || '7997048346',
    dataDir: './data',
    defaultDelay: 60, // default delay in seconds
    defaultTrialHours: 6, // default trial subscription hours
    trialClaimLimitDays: 30, // can claim trial once every 30 days
    autoBackupInterval: 1800000, // 30 minutes in milliseconds
    autoClearCacheInterval: 3600000, // 1 hour in milliseconds
    reportInterval: 604800000, // 7 days in milliseconds
    reconnectDelay: 5000, // 5 seconds delay for reconnect attempts
    messageDelay: 3000, // 3 seconds delay for message deletion
};
