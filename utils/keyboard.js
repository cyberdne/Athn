// Utility function to create keyboards for the Telegram bot
const config = require('../config');
const { subscriptions } = require('../database');

// Main menu keyboards
const mainKeyboard = (userId) => {
    const isOwner = userId == config.owner;
    const isSubscribed = subscriptions.isActive(userId);
    const canClaimTrial = subscriptions.canClaimTrial(userId);
    
    const keyboard = [];
    
    // Owner-only buttons
    if (isOwner) {
        keyboard.push([
            { text: '👑 Owner Panel', callback_data: 'owner_panel' }
        ]);
    }
    
    // Subscriber-only buttons
    if (isOwner || isSubscribed) {
        keyboard.push([
            { text: '🤖 Control UserBot', callback_data: 'control_userbot' }
        ]);
    }
    
    // Free user buttons
    keyboard.push([
        { text: '✨ Features', callback_data: 'features' },
        { text: '👨‍💼 Admin', callback_data: 'contact_admin' }
    ]);
    
    keyboard.push([
        { text: '💬 Testimonials', callback_data: 'testimonials' },
        { text: '🐞 Report Bug', callback_data: 'report_bug' }
    ]);
    
    // Trial button for eligible users
    if (canClaimTrial && !isOwner && !isSubscribed) {
        keyboard.push([
            { text: '🎁 Claim Free Trial', callback_data: 'claim_trial' }
        ]);
    }
    
    return {
        inline_keyboard: keyboard
    };
};

// Owner panel keyboard
const ownerPanelKeyboard = () => {
    return {
        inline_keyboard: [
            [
                { text: '➕ Add UserBot', callback_data: 'add_userbot' },
                { text: '➕ Add Subscription', callback_data: 'add_subscription' }
            ],
            [
                { text: '⏱️ Extend Subscription', callback_data: 'extend_subscription' },
                { text: '📝 Manage Users', callback_data: 'manage_users' }
            ],
            [
                { text: '📢 Broadcast', callback_data: 'broadcast' },
                { text: '⚙️ Bot Settings', callback_data: 'bot_settings' }
            ],
            [
                { text: '✨ Premium Features', callback_data: 'premium_features' },
                { text: '📊 Bot Statistics', callback_data: 'bot_statistics' }
            ],
            [
                { text: '🔙 Back to Main Menu', callback_data: 'main_menu' }
            ]
        ]
    };
};

// Bot settings keyboard
const botSettingsKeyboard = (settings) => {
    return {
        inline_keyboard: [
            [
                { text: '📋 Set Log Channel', callback_data: 'set_log_channel' },
                { text: '💬 Set Testimonial Channel', callback_data: 'set_testimonial_channel' }
            ],
            [
                { text: '📝 Set Report Channel', callback_data: 'set_report_channel' },
                { text: '📊 Set Register Channel', callback_data: 'set_register_channel' }
            ],
            [
                { 
                    text: `🔄 Auto Backup: ${settings.autoBackup ? '✅ ON' : '❌ OFF'}`, 
                    callback_data: 'toggle_auto_backup' 
                }
            ],
            [
                { 
                    text: `🗑️ Auto Clear Cache: ${settings.autoClearCache ? '✅ ON' : '❌ OFF'}`, 
                    callback_data: 'toggle_auto_clear_cache' 
                }
            ],
            [
                { 
                    text: `🔔 Auto Notification: ${settings.autoNotification ? '✅ ON' : '❌ OFF'}`, 
                    callback_data: 'toggle_auto_notification' 
                }
            ],
            [
                { text: '⏱️ Set Trial Duration', callback_data: 'set_trial_duration' }
            ],
            [
                { text: '🔙 Back to Owner Panel', callback_data: 'owner_panel' }
            ]
        ]
    };
};

// Premium features keyboard
const premiumFeaturesKeyboard = () => {
    return {
        inline_keyboard: [
            [
                { text: '🎭 Premium Emojis', callback_data: 'premium_emojis' },
                { text: '🔄 Auto Update', callback_data: 'auto_update' }
            ],
            [
                { text: '⏭️ Auto Skip', callback_data: 'auto_skip' },
                { text: '📝 Template Format', callback_data: 'template_format' }
            ],
            [
                { text: '🔙 Back to Owner Panel', callback_data: 'owner_panel' }
            ]
        ]
    };
};

// UserBot premium toggle keyboard
const userbotPremiumToggleKeyboard = (userbotId, feature, isEnabled) => {
    return {
        inline_keyboard: [
            [
                { 
                    text: `${isEnabled ? '✅ Enabled' : '❌ Disabled'}`, 
                    callback_data: `toggle_premium_${feature}_${userbotId}_${isEnabled ? 0 : 1}` 
                }
            ],
            [
                { text: '🔙 Back to Premium Features', callback_data: 'premium_features' }
            ]
        ]
    };
};

// UserBot selection keyboard
const userbotSelectionKeyboard = (userbots, callbackPrefix) => {
    const keyboard = [];
    const rowSize = 2;
    
    // Add userbot buttons, 2 per row
    for (let i = 0; i < userbots.length; i += rowSize) {
        const row = [];
        for (let j = 0; j < rowSize && i + j < userbots.length; j++) {
            const userbot = userbots[i + j];
            row.push({
                text: `${userbot.username || userbot.phoneNumber || 'UserBot'}`,
                callback_data: `${callbackPrefix}_${userbot.id}`
            });
        }
        keyboard.push(row);
    }
    
    // Add back button
    keyboard.push([
        { text: '🔙 Back', callback_data: 'owner_panel' }
    ]);
    
    return {
        inline_keyboard: keyboard
    };
};

// User control keyboard
const userControlKeyboard = (userbots) => {
    const keyboard = [];
    
    // If user has multiple userbots, let them select one first
    if (userbots.length > 1) {
        keyboard.push([
            { text: '📱 Select UserBot', callback_data: 'select_userbot' }
        ]);
    } else if (userbots.length === 1) {
        // If only one userbot, add control buttons directly
        const userbot = userbots[0];
        keyboard.push([
            { 
                text: `${userbot.isActive ? '⏹️ Stop' : '▶️ Start'} Jaseb Process`,
                callback_data: `toggle_jaseb_${userbot.id}` 
            }
        ]);
        
        keyboard.push([
            { text: '✏️ Set Text/Image', callback_data: `set_message_${userbot.id}` },
            { text: '⏱️ Set Delay', callback_data: `set_delay_${userbot.id}` }
        ]);
        
        keyboard.push([
            { text: '📥 Auto Join Groups', callback_data: `auto_join_${userbot.id}` },
            { text: '📊 Jaseb Statistics', callback_data: `jaseb_stats_${userbot.id}` }
        ]);
        
        keyboard.push([
            { text: '🔄 Set Send Mode', callback_data: `set_send_mode_${userbot.id}` }
        ]);
    } else {
        // No userbots
        keyboard.push([
            { text: 'No UserBots Available', callback_data: 'no_action' }
        ]);
    }
    
    keyboard.push([
        { text: '📖 How to Use', callback_data: 'how_to_use' },
        { text: '🔙 Back to Main Menu', callback_data: 'main_menu' }
    ]);
    
    return {
        inline_keyboard: keyboard
    };
};

// Send mode settings keyboard
const sendModeKeyboard = (userbotId, currentMode, currentSendType) => {
    return {
        inline_keyboard: [
            [
                { text: 'Send Mode:', callback_data: 'no_action' }
            ],
            [
                { 
                    text: `${currentMode === 'forward' ? '✅ Forward' : 'Forward'}`,
                    callback_data: `set_mode_${userbotId}_forward` 
                },
                { 
                    text: `${currentMode === 'copypaste' ? '✅ Copy/Paste' : 'Copy/Paste'}`,
                    callback_data: `set_mode_${userbotId}_copypaste` 
                }
            ],
            [
                { text: 'Distribution Type:', callback_data: 'no_action' }
            ],
            [
                { 
                    text: `${currentSendType === 'instant' ? '✅ Instant' : 'Instant'}`,
                    callback_data: `set_send_type_${userbotId}_instant` 
                },
                { 
                    text: `${currentSendType === 'pergroup' ? '✅ Per Group' : 'Per Group'}`,
                    callback_data: `set_send_type_${userbotId}_pergroup` 
                }
            ],
            [
                { text: '🔙 Back', callback_data: 'control_userbot' }
            ]
        ]
    };
};

// Features keyboard
const featuresKeyboard = () => {
    return {
        inline_keyboard: [
            [
                { text: '📱 UserBot Control', callback_data: 'feature_userbot_control' }
            ],
            [
                { text: '🔄 Auto-Distribution', callback_data: 'feature_auto_distribution' }
            ],
            [
                { text: '✨ Premium Benefits', callback_data: 'feature_premium' }
            ],
            [
                { text: '💰 Pricing', callback_data: 'feature_pricing' }
            ],
            [
                { text: '🔙 Back to Main Menu', callback_data: 'main_menu' }
            ]
        ]
    };
};

// General back button
const backButton = (callbackData) => {
    return {
        inline_keyboard: [
            [
                { text: '🔙 Back', callback_data: callbackData || 'main_menu' }
            ]
        ]
    };
};

module.exports = {
    mainKeyboard,
    ownerPanelKeyboard,
    botSettingsKeyboard,
    premiumFeaturesKeyboard,
    userbotPremiumToggleKeyboard,
    userbotSelectionKeyboard,
    userControlKeyboard,
    sendModeKeyboard,
    featuresKeyboard,
    backButton
};
