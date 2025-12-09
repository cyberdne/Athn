const fs = require('fs');
const path = require('path');
const config = require('./config');

// Create data directory if it doesn't exist
if (!fs.existsSync(config.dataDir)) {
    fs.mkdirSync(config.dataDir, { recursive: true });
}

// Define file paths
const usersFile = path.join(config.dataDir, 'users.json');
const userbotsFile = path.join(config.dataDir, 'userbots.json');
const settingsFile = path.join(config.dataDir, 'settings.json');
const subscriptionsFile = path.join(config.dataDir, 'subscriptions.json');

// Initialize database files if they don't exist
const initializeFiles = () => {
    if (!fs.existsSync(usersFile)) {
        fs.writeFileSync(usersFile, JSON.stringify([]));
    }
    if (!fs.existsSync(userbotsFile)) {
        fs.writeFileSync(userbotsFile, JSON.stringify([]));
    }
    if (!fs.existsSync(settingsFile)) {
        fs.writeFileSync(settingsFile, JSON.stringify({
            logChannel: null,
            testimonialChannel: null,
            reportChannel: null,
            registerChannel: null,
            autoBackup: true,
            autoClearCache: true,
            trialHours: config.defaultTrialHours,
            autoNotification: true
        }));
    }
    if (!fs.existsSync(subscriptionsFile)) {
        fs.writeFileSync(subscriptionsFile, JSON.stringify([]));
    }
};

// Initialize files
initializeFiles();

// User methods
const users = {
    getAll: () => {
        try {
            const data = fs.readFileSync(usersFile, 'utf8');
            return JSON.parse(data);
        } catch (err) {
            console.error('Error reading users file:', err);
            return [];
        }
    },
    
    get: (userId) => {
        const users = users.getAll();
        return users.find(user => user.id === userId);
    },
    
    add: (user) => {
        const users = users.getAll();
        const existingUserIndex = users.findIndex(u => u.id === user.id);
        
        if (existingUserIndex === -1) {
            users.push({
                ...user,
                registeredAt: new Date().toISOString(),
                lastActivity: new Date().toISOString()
            });
        } else {
            users[existingUserIndex] = {
                ...users[existingUserIndex],
                ...user,
                lastActivity: new Date().toISOString()
            };
        }
        
        fs.writeFileSync(usersFile, JSON.stringify(users, null, 2));
        return true;
    },
    
    update: (userId, updates) => {
        const users = users.getAll();
        const userIndex = users.findIndex(user => user.id === userId);
        
        if (userIndex !== -1) {
            users[userIndex] = {
                ...users[userIndex],
                ...updates,
                lastActivity: new Date().toISOString()
            };
            fs.writeFileSync(usersFile, JSON.stringify(users, null, 2));
            return true;
        }
        return false;
    },
    
    remove: (userId) => {
        const users = users.getAll();
        const filteredUsers = users.filter(user => user.id !== userId);
        
        if (users.length !== filteredUsers.length) {
            fs.writeFileSync(usersFile, JSON.stringify(filteredUsers, null, 2));
            return true;
        }
        return false;
    },
    
    updateActivity: (userId) => {
        const users = users.getAll();
        const userIndex = users.findIndex(user => user.id === userId);
        
        if (userIndex !== -1) {
            users[userIndex].lastActivity = new Date().toISOString();
            fs.writeFileSync(usersFile, JSON.stringify(users, null, 2));
        }
    }
};

// UserBot methods
const userbots = {
    getAll: () => {
        try {
            const data = fs.readFileSync(userbotsFile, 'utf8');
            return JSON.parse(data);
        } catch (err) {
            console.error('Error reading userbots file:', err);
            return [];
        }
    },
    
    getByUser: (userId) => {
        const allUserbots = userbots.getAll();
        return allUserbots.filter(bot => bot.ownerId === userId);
    },
    
    get: (userbotId) => {
        const allUserbots = userbots.getAll();
        return allUserbots.find(bot => bot.id === userbotId);
    },
    
    add: (userbot) => {
        const allUserbots = userbots.getAll();
        const newUserbot = {
            ...userbot,
            id: Date.now().toString(),
            addedAt: new Date().toISOString(),
            isActive: false,
            lastActive: null,
            groups: [],
            premium: {
                premiumEmojis: false,
                autoUpdate: false,
                autoSkip: false,
                templateFormat: false
            },
            settings: {
                delay: config.defaultDelay,
                mode: 'copypaste',
                sendType: 'pergroup'
            }
        };
        
        allUserbots.push(newUserbot);
        fs.writeFileSync(userbotsFile, JSON.stringify(allUserbots, null, 2));
        return newUserbot;
    },
    
    update: (userbotId, updates) => {
        const allUserbots = userbots.getAll();
        const botIndex = allUserbots.findIndex(bot => bot.id === userbotId);
        
        if (botIndex !== -1) {
            allUserbots[botIndex] = {
                ...allUserbots[botIndex],
                ...updates
            };
            fs.writeFileSync(userbotsFile, JSON.stringify(allUserbots, null, 2));
            return true;
        }
        return false;
    },
    
    remove: (userbotId) => {
        const allUserbots = userbots.getAll();
        const filteredBots = allUserbots.filter(bot => bot.id !== userbotId);
        
        if (allUserbots.length !== filteredBots.length) {
            fs.writeFileSync(userbotsFile, JSON.stringify(filteredBots, null, 2));
            return true;
        }
        return false;
    },
    
    updateGroups: (userbotId, groups) => {
        const allUserbots = userbots.getAll();
        const botIndex = allUserbots.findIndex(bot => bot.id === userbotId);
        
        if (botIndex !== -1) {
            allUserbots[botIndex].groups = groups;
            fs.writeFileSync(userbotsFile, JSON.stringify(allUserbots, null, 2));
            return true;
        }
        return false;
    },
    
    setPremiumFeature: (userbotId, feature, value) => {
        const allUserbots = userbots.getAll();
        const botIndex = allUserbots.findIndex(bot => bot.id === userbotId);
        
        if (botIndex !== -1) {
            allUserbots[botIndex].premium[feature] = value;
            fs.writeFileSync(userbotsFile, JSON.stringify(allUserbots, null, 2));
            return true;
        }
        return false;
    }
};

// Settings methods
const settings = {
    get: () => {
        try {
            const data = fs.readFileSync(settingsFile, 'utf8');
            return JSON.parse(data);
        } catch (err) {
            console.error('Error reading settings file:', err);
            return {
                logChannel: null,
                testimonialChannel: null,
                reportChannel: null,
                registerChannel: null,
                autoBackup: true,
                autoClearCache: true,
                trialHours: config.defaultTrialHours,
                autoNotification: true
            };
        }
    },
    
    update: (updates) => {
        const currentSettings = settings.get();
        const newSettings = {
            ...currentSettings,
            ...updates
        };
        fs.writeFileSync(settingsFile, JSON.stringify(newSettings, null, 2));
        return newSettings;
    }
};

// Subscription methods
const subscriptions = {
    getAll: () => {
        try {
            const data = fs.readFileSync(subscriptionsFile, 'utf8');
            return JSON.parse(data);
        } catch (err) {
            console.error('Error reading subscriptions file:', err);
            return [];
        }
    },
    
    get: (userId) => {
        const allSubs = subscriptions.getAll();
        return allSubs.find(sub => sub.userId === userId);
    },
    
    add: (subscription) => {
        const allSubs = subscriptions.getAll();
        const existingSubIndex = allSubs.findIndex(sub => sub.userId === subscription.userId);
        
        if (existingSubIndex === -1) {
            allSubs.push(subscription);
        } else {
            allSubs[existingSubIndex] = {
                ...allSubs[existingSubIndex],
                ...subscription
            };
        }
        
        fs.writeFileSync(subscriptionsFile, JSON.stringify(allSubs, null, 2));
        return true;
    },
    
    remove: (userId) => {
        const allSubs = subscriptions.getAll();
        const filteredSubs = allSubs.filter(sub => sub.userId !== userId);
        
        if (allSubs.length !== filteredSubs.length) {
            fs.writeFileSync(subscriptionsFile, JSON.stringify(filteredSubs, null, 2));
            return true;
        }
        return false;
    },
    
    isActive: (userId) => {
        const sub = subscriptions.get(userId);
        
        if (!sub) return false;
        
        const now = new Date().getTime();
        const expiry = new Date(sub.expiresAt).getTime();
        
        return now < expiry;
    },
    
    canClaimTrial: (userId) => {
        const sub = subscriptions.get(userId);
        
        // If no subscription record, can claim
        if (!sub) return true;
        
        // If has a trial record, check if it's been more than 30 days
        if (sub.lastTrialClaim) {
            const now = new Date().getTime();
            const lastClaim = new Date(sub.lastTrialClaim).getTime();
            const daysDiff = (now - lastClaim) / (1000 * 60 * 60 * 24);
            
            return daysDiff >= config.trialClaimLimitDays;
        }
        
        return true;
    },
    
    claimTrial: (userId) => {
        const allSubs = subscriptions.getAll();
        const existingSubIndex = allSubs.findIndex(sub => sub.userId === userId);
        const botSettings = settings.get();
        
        const now = new Date();
        const expiryDate = new Date(now);
        expiryDate.setHours(expiryDate.getHours() + botSettings.trialHours);
        
        if (existingSubIndex === -1) {
            // Create new subscription
            allSubs.push({
                userId,
                isActive: true,
                startedAt: now.toISOString(),
                expiresAt: expiryDate.toISOString(),
                lastTrialClaim: now.toISOString(),
                isTrial: true
            });
        } else {
            // Update existing subscription
            allSubs[existingSubIndex] = {
                ...allSubs[existingSubIndex],
                isActive: true,
                startedAt: now.toISOString(),
                expiresAt: expiryDate.toISOString(),
                lastTrialClaim: now.toISOString(),
                isTrial: true
            };
        }
        
        fs.writeFileSync(subscriptionsFile, JSON.stringify(allSubs, null, 2));
        return true;
    },
    
    addSubscription: (userId, durationDays) => {
        const allSubs = subscriptions.getAll();
        const existingSubIndex = allSubs.findIndex(sub => sub.userId === userId);
        
        const now = new Date();
        let expiryDate;
        
        // If there's an existing active subscription, extend it
        if (existingSubIndex !== -1 && subscriptions.isActive(userId)) {
            expiryDate = new Date(allSubs[existingSubIndex].expiresAt);
        } else {
            expiryDate = new Date(now);
        }
        
        // Add days
        expiryDate.setDate(expiryDate.getDate() + durationDays);
        
        if (existingSubIndex === -1) {
            // Create new subscription
            allSubs.push({
                userId,
                isActive: true,
                startedAt: now.toISOString(),
                expiresAt: expiryDate.toISOString(),
                isTrial: false
            });
        } else {
            // Update existing subscription
            allSubs[existingSubIndex] = {
                ...allSubs[existingSubIndex],
                isActive: true,
                expiresAt: expiryDate.toISOString(),
                isTrial: false
            };
        }
        
        fs.writeFileSync(subscriptionsFile, JSON.stringify(allSubs, null, 2));
        return true;
    }
};

module.exports = {
    users,
    userbots,
    settings,
    subscriptions
};
