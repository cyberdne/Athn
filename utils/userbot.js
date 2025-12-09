const { TelegramClient } = require('telegram');
const { StringSession } = require('telegram/sessions');
const { NewMessage } = require('telegram/events');
const input = require('input');
const fs = require('fs');
const path = require('path');
const config = require('../config');
const { userbots, settings } = require('../database');
const logger = require('./logger');

// Store active userbot clients
const activeUserbots = new Map();

// Initialize a userbot client
const initUserbot = async (userbotId) => {
    const userbot = userbots.get(userbotId);
    
    if (!userbot) {
        throw new Error(`UserBot with ID ${userbotId} not found`);
    }
    
    if (activeUserbots.has(userbotId)) {
        return activeUserbots.get(userbotId);
    }
    
    try {
        const session = new StringSession(userbot.session);
        const client = new TelegramClient(
            session,
            parseInt(userbot.apiId),
            userbot.apiHash,
            {
                connectionRetries: 5,
                maxConcurrentDownloads: 10
            }
        );
        
        await client.connect();
        
        if (!client.connected) {
            throw new Error('Failed to connect UserBot');
        }
        
        // Store active client
        activeUserbots.set(userbotId, {
            client,
            isActive: false,
            currentTask: null,
            stats: {
                sent: 0,
                failed: 0,
                lastSentGroup: null,
                startTime: null,
                lastUpdate: null
            },
            message: userbot.lastMessage || {
                type: 'text',
                content: null
            }
        });
        
        // Auto scan groups
        await scanGroups(userbotId);
        
        return activeUserbots.get(userbotId);
    } catch (error) {
        logger.error(`Error initializing UserBot ${userbotId}:`, error);
        throw error;
    }
};

// Scan groups and channels from the userbot's dialogs
const scanGroups = async (userbotId) => {
    const userbotData = activeUserbots.get(userbotId);
    
    if (!userbotData || !userbotData.client) {
        throw new Error('UserBot client not initialized');
    }
    
    try {
        const { client } = userbotData;
        const groups = [];
        
        // Get dialogs (chats)
        const dialogs = await client.getDialogs({});
        
        // Filter groups and channels
        for (const dialog of dialogs) {
            const entity = dialog.entity;
            
            // Check if it's a group or channel
            if (entity.className === 'Channel' || entity.className === 'Chat') {
                groups.push({
                    id: entity.id.toString(),
                    title: entity.title,
                    username: entity.username || null,
                    type: entity.className === 'Channel' ? 'channel' : 'group',
                    participants: entity.participantsCount || 0
                });
            }
        }
        
        // Update groups in database
        userbots.updateGroups(userbotId, groups);
        
        return groups;
    } catch (error) {
        logger.error(`Error scanning groups for UserBot ${userbotId}:`, error);
        throw error;
    }
};

// Auto-join groups from target channel
const autoJoinGroups = async (userbotId, targetChannelId) => {
    const userbotData = activeUserbots.get(userbotId);
    
    if (!userbotData || !userbotData.client) {
        throw new Error('UserBot client not initialized');
    }
    
    try {
        const { client } = userbotData;
        const userbot = userbots.get(userbotId);
        const delay = userbot.settings.delay * 1000;
        const joinedGroups = [];
        
        // Get messages from target channel
        const messages = await client.getMessages(targetChannelId, {
            limit: 100 // Limit to 100 messages for safety
        });
        
        for (const message of messages) {
            // Extract entities (URLs)
            if (message.entities) {
                for (const entity of message.entities) {
                    if (entity.className === 'MessageEntityUrl' || entity.className === 'MessageEntityTextUrl') {
                        const url = entity.className === 'MessageEntityTextUrl' ? entity.url : message.text.substring(entity.offset, entity.offset + entity.length);
                        
                        // Check if it's a Telegram invite link
                        if (url.includes('t.me/') || url.includes('telegram.me/')) {
                            try {
                                // Try to join the group
                                await client.invoke(
                                    new ChannelJoinRequest({
                                        channel: url
                                    })
                                );
                                
                                joinedGroups.push(url);
                                logger.info(`UserBot ${userbotId} joined group: ${url}`);
                                
                                // Wait delay before joining next group
                                await new Promise(resolve => setTimeout(resolve, delay));
                            } catch (joinError) {
                                logger.error(`Failed to join group ${url}:`, joinError.message);
                            }
                        }
                    }
                }
            }
        }
        
        // Rescan groups after joining
        await scanGroups(userbotId);
        
        return joinedGroups;
    } catch (error) {
        logger.error(`Error auto-joining groups for UserBot ${userbotId}:`, error);
        throw error;
    }
};

// Set message for distribution
const setMessage = async (userbotId, message) => {
    const userbot = userbots.get(userbotId);
    
    if (!userbot) {
        throw new Error(`UserBot with ID ${userbotId} not found`);
    }
    
    const userbotData = activeUserbots.get(userbotId);
    
    if (userbotData) {
        userbotData.message = message;
    }
    
    // Update in database
    userbots.update(userbotId, { lastMessage: message });
    
    return true;
};

// Start the jaseb process
const startJasebProcess = async (userbotId, telegramBot) => {
    const userbotData = activeUserbots.get(userbotId);
    
    if (!userbotData || !userbotData.client) {
        throw new Error('UserBot client not initialized');
    }
    
    const userbot = userbots.get(userbotId);
    
    if (!userbot) {
        throw new Error(`UserBot with ID ${userbotId} not found`);
    }
    
    // Check if already active
    if (userbotData.isActive) {
        return {
            success: false,
            message: 'Jaseb process is already running'
        };
    }
    
    // Check if message is set
    if (!userbotData.message || !userbotData.message.content) {
        return {
            success: false,
            message: 'No message content set for distribution'
        };
    }
    
    // Reset stats
    userbotData.stats = {
        sent: 0,
        failed: 0,
        lastSentGroup: null,
        startTime: new Date(),
        lastUpdate: new Date()
    };
    
    // Mark as active
    userbotData.isActive = true;
    userbots.update(userbotId, { isActive: true });
    
    // Create a progress message for the owner
    const progressMsg = await telegramBot.sendMessage(
        userbot.ownerId,
        generateProgressMessage(userbotData.stats, userbot),
        { parse_mode: 'HTML' }
    );
    
    // Store progress message ID
    userbotData.progressMessageId = progressMsg.message_id;
    
    // Start the distribution process
    userbotData.currentTask = startDistribution(
        userbotId, 
        telegramBot, 
        userbot.ownerId,
        progressMsg.message_id
    );
    
    return {
        success: true,
        message: 'Jaseb process started successfully'
    };
};

// Stop the jaseb process
const stopJasebProcess = async (userbotId, telegramBot) => {
    const userbotData = activeUserbots.get(userbotId);
    
    if (!userbotData) {
        return {
            success: false,
            message: 'UserBot not found or not initialized'
        };
    }
    
    if (!userbotData.isActive) {
        return {
            success: false,
            message: 'Jaseb process is not running'
        };
    }
    
    // Clear current task
    clearTimeout(userbotData.currentTask);
    
    // Mark as inactive
    userbotData.isActive = false;
    userbots.update(userbotId, { isActive: false });
    
    const userbot = userbots.get(userbotId);
    
    // Final progress update
    if (userbotData.progressMessageId) {
        try {
            await telegramBot.editMessageText(
                generateProgressMessage(userbotData.stats, userbot, true),
                {
                    chat_id: userbot.ownerId,
                    message_id: userbotData.progressMessageId,
                    parse_mode: 'HTML'
                }
            );
        } catch (error) {
            logger.error(`Error updating final progress message:`, error);
        }
    }
    
    return {
        success: true,
        message: 'Jaseb process stopped successfully'
    };
};

// Distribution process
const startDistribution = (userbotId, telegramBot, ownerId, progressMsgId) => {
    const userbotData = activeUserbots.get(userbotId);
    const userbot = userbots.get(userbotId);
    
    if (!userbotData || !userbotData.client || !userbotData.isActive) {
        return;
    }
    
    const { client, message } = userbotData;
    const groups = userbot.groups || [];
    const delay = userbot.settings.delay * 1000;
    const mode = userbot.settings.mode || 'copypaste';
    const sendType = userbot.settings.sendType || 'pergroup';
    
    // No groups to send to
    if (groups.length === 0) {
        userbotData.isActive = false;
        userbots.update(userbotId, { isActive: false });
        return;
    }
    
    // Function to update progress periodically
    const updateProgress = async () => {
        if (!userbotData.isActive) return;
        
        try {
            await telegramBot.editMessageText(
                generateProgressMessage(userbotData.stats, userbot),
                {
                    chat_id: ownerId,
                    message_id: progressMsgId,
                    parse_mode: 'HTML'
                }
            );
            userbotData.stats.lastUpdate = new Date();
        } catch (error) {
            logger.error(`Error updating progress message:`, error);
        }
        
        // Schedule next update
        setTimeout(updateProgress, 10000); // Update every 10 seconds
    };
    
    // Start progress updates
    updateProgress();
    
    // Function to send message to a single group
    const sendToGroup = async (group) => {
        try {
            if (mode === 'forward') {
                // Forward from saved message
                // In a real implementation, you'd have a saved message to forward from
                // This is simplified for demonstration
                await client.forwardMessages(
                    group.id,
                    {
                        fromPeer: 'me',
                        ids: [message.messageId]
                    }
                );
            } else {
                // Copy/paste mode
                if (message.type === 'text') {
                    await client.sendMessage(group.id, { message: message.content });
                } else if (message.type === 'photo') {
                    await client.sendMessage(group.id, {
                        message: message.caption || '',
                        file: message.content
                    });
                } else if (message.type === 'video') {
                    await client.sendMessage(group.id, {
                        message: message.caption || '',
                        file: message.content
                    });
                }
            }
            
            userbotData.stats.sent++;
            userbotData.stats.lastSentGroup = group.title;
            
        } catch (error) {
            userbotData.stats.failed++;
            logger.error(`Failed to send message to ${group.title}:`, error.message);
            
            // If premium auto-skip is enabled, remove the group from the list
            if (userbot.premium.autoSkip) {
                userbot.groups = userbot.groups.filter(g => g.id !== group.id);
                userbots.updateGroups(userbotId, userbot.groups);
            }
        }
    };
    
    // Instant mode - send to all groups with minimal delay
    if (sendType === 'instant') {
        // Process groups in batches to avoid rate limits
        const batchSize = 5;
        const processBatch = async (startIndex) => {
            if (!userbotData.isActive) return;
            
            const batch = groups.slice(startIndex, startIndex + batchSize);
            
            if (batch.length === 0) {
                // All groups processed, start over
                userbotData.currentTask = setTimeout(() => {
                    processBatch(0);
                }, delay);
                return;
            }
            
            // Send to all groups in the batch
            const promises = batch.map(group => sendToGroup(group));
            await Promise.all(promises);
            
            // Process next batch after a short delay
            userbotData.currentTask = setTimeout(() => {
                processBatch(startIndex + batchSize);
            }, 1000); // 1 second between batches
        };
        
        // Start processing
        processBatch(0);
    } 
    // Per-group mode - send one by one with the specified delay
    else {
        let groupIndex = 0;
        
        const processNext = async () => {
            if (!userbotData.isActive) return;
            
            if (groupIndex >= groups.length) {
                groupIndex = 0;
            }
            
            const group = groups[groupIndex];
            await sendToGroup(group);
            
            groupIndex++;
            
            // Schedule next send
            userbotData.currentTask = setTimeout(processNext, delay);
        };
        
        // Start processing
        processNext();
    }
};

// Generate progress message with nice formatting and emojis
const generateProgressMessage = (stats, userbot, isStopped = false) => {
    const elapsedTime = stats.startTime ? Math.floor((new Date() - stats.startTime) / 1000) : 0;
    const hours = Math.floor(elapsedTime / 3600);
    const minutes = Math.floor((elapsedTime % 3600) / 60);
    const seconds = elapsedTime % 60;
    
    const timeString = `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
    
    // Calculate success rate
    const total = stats.sent + stats.failed;
    const successRate = total > 0 ? Math.round((stats.sent / total) * 100) : 0;
    
    // Calculate estimated time to complete all groups
    const groupsCount = userbot.groups?.length || 0;
    let estimatedTimeStr = 'Calculating...';
    
    if (total > 0 && !isStopped) {
        const timePerMessage = elapsedTime / total;
        const remainingGroups = groupsCount;
        const estimatedSeconds = remainingGroups * timePerMessage;
        
        const estHours = Math.floor(estimatedSeconds / 3600);
        const estMinutes = Math.floor((estimatedSeconds % 3600) / 60);
        const estSeconds = Math.floor(estimatedSeconds % 60);
        
        estimatedTimeStr = `${estHours.toString().padStart(2, '0')}:${estMinutes.toString().padStart(2, '0')}:${estSeconds.toString().padStart(2, '0')}`;
    }
    
    // Generate progress bar
    const progressBarLength = 20;
    const progressFilled = Math.floor((successRate / 100) * progressBarLength);
    const progressBar = '█'.repeat(progressFilled) + '░'.repeat(progressBarLength - progressFilled);
    
    return `
<b>🚀 JASEB PROGRESS REPORT ${isStopped ? '(STOPPED)' : '(RUNNING)'}</b>
━━━━━━━━━━━━━━━━━━━━━━
<b>🤖 UserBot:</b> ${userbot.username || userbot.phoneNumber || 'Unknown'}
<b>⏱️ Running time:</b> ${timeString}
<b>📊 Statistics:</b>

<b>✅ Success:</b> ${stats.sent} messages
<b>❌ Failed:</b> ${stats.failed} messages
<b>🎯 Success rate:</b> ${successRate}%

<b>📈 Progress:</b>
${progressBar} ${successRate}%

<b>🏁 Target groups:</b> ${groupsCount}
${stats.lastSentGroup ? `<b>🔄 Last group:</b> ${stats.lastSentGroup}` : ''}
${!isStopped ? `<b>⏳ Est. completion:</b> ${estimatedTimeStr}` : ''}

${isStopped ? '<b>⛔ Process stopped</b>' : '<i>Process running... Please wait</i>'}
${isStopped ? `<b>📝 Summary:</b> Sent ${stats.sent} messages to ${groupsCount} groups` : ''}
`;
};

// Close all userbot connections
const disconnectAll = async () => {
    const promises = [];
    
    for (const [userbotId, userbotData] of activeUserbots.entries()) {
        if (userbotData.client) {
            promises.push(userbotData.client.disconnect());
        }
    }
    
    await Promise.all(promises);
    activeUserbots.clear();
    
    return true;
};

module.exports = {
    initUserbot,
    scanGroups,
    autoJoinGroups,
    setMessage,
    startJasebProcess,
    stopJasebProcess,
    disconnectAll
};
