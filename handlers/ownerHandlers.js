const { Telegraf } = require('telegraf');
const { users, userbots, settings, subscriptions } = require('../database');
const keyboard = require('../utils/keyboard');
const userbot = require('../utils/userbot');
const logger = require('../utils/logger');
const backup = require('../utils/backup');
const report = require('../utils/report');
const config = require('../config');

// Setup owner handlers
const setupOwnerHandlers = (bot) => {
    // Add UserBot handler
    bot.action('add_userbot', async (ctx) => {
        if (ctx.from.id != config.owner) {
            return ctx.answerCbQuery('Only owner can access this feature!');
        }
        
        try {
            await ctx.deleteMessage();
            await ctx.reply(
                '🤖 <b>Add New UserBot</b>\n\n' +
                'Please send the UserBot information in the following format:\n\n' +
                '<code>api_id|api_hash|phone_number|session_string|owner_id</code>\n\n' +
                'Example:\n<code>12345678|1a2b3c4d5e6f7g8h9i0j|+628123456789|1BQANOTEuMTA0LjE4NC4xNz...|123456789</code>\n\n' +
                '<i>Note: owner_id is the Telegram ID of the user who will control this UserBot</i>\n\n' +
                'Or type /cancel to cancel this operation.',
                { 
                    parse_mode: 'HTML',
                    reply_markup: keyboard.backButton('owner_panel')
                }
            );
            
            // Set conversation state
            bot.context.userStates = bot.context.userStates || {};
            bot.context.userStates[ctx.from.id] = {
                action: 'add_userbot',
                step: 'waiting_userbot_info'
            };
        } catch (error) {
            logger.error('Error in add_userbot handler:', error);
            await ctx.reply('Error processing your request. Please try again.');
        }
    });
    
    // Add Subscription handler
    bot.action('add_subscription', async (ctx) => {
        if (ctx.from.id != config.owner) {
            return ctx.answerCbQuery('Only owner can access this feature!');
        }
        
        try {
            await ctx.deleteMessage();
            await ctx.reply(
                '💰 <b>Add New Subscription</b>\n\n' +
                'Please send the user ID and subscription duration in days:\n\n' +
                '<code>user_id|duration_days</code>\n\n' +
                'Example:\n<code>123456789|30</code>\n\n' +
                'Or type /cancel to cancel this operation.',
                { 
                    parse_mode: 'HTML',
                    reply_markup: keyboard.backButton('owner_panel')
                }
            );
            
            // Set conversation state
            bot.context.userStates = bot.context.userStates || {};
            bot.context.userStates[ctx.from.id] = {
                action: 'add_subscription',
                step: 'waiting_subscription_info'
            };
        } catch (error) {
            logger.error('Error in add_subscription handler:', error);
            await ctx.reply('Error processing your request. Please try again.');
        }
    });
    
    // Extend subscription handler
    bot.action('extend_subscription', async (ctx) => {
        if (ctx.from.id != config.owner) {
            return ctx.answerCbQuery('Only owner can access this feature!');
        }
        
        try {
            await ctx.deleteMessage();
            await ctx.reply(
                '⏱️ <b>Extend Subscription</b>\n\n' +
                'Please send the user ID and additional subscription days:\n\n' +
                '<code>user_id|additional_days</code>\n\n' +
                'Example:\n<code>123456789|30</code>\n\n' +
                'Or type /cancel to cancel this operation.',
                { 
                    parse_mode: 'HTML',
                    reply_markup: keyboard.backButton('owner_panel')
                }
            );
            
            // Set conversation state
            bot.context.userStates = bot.context.userStates || {};
            bot.context.userStates[ctx.from.id] = {
                action: 'extend_subscription',
                step: 'waiting_extension_info'
            };
        } catch (error) {
            logger.error('Error in extend_subscription handler:', error);
            await ctx.reply('Error processing your request. Please try again.');
        }
    });
    
    // Manage Users handler
    bot.action('manage_users', async (ctx) => {
        if (ctx.from.id != config.owner) {
            return ctx.answerCbQuery('Only owner can access this feature!');
        }
        
        try {
            await ctx.deleteMessage();
            
            // Get users statistics
            const allUsers = users.getAll();
            const totalUsers = allUsers.length;
            const activeUsers = allUsers.filter(user => {
                const lastActivity = new Date(user.lastActivity);
                const daysDiff = (new Date() - lastActivity) / (1000 * 60 * 60 * 24);
                return daysDiff <= 7; // Active in the last 7 days
            }).length;
            
            const subscribedUsers = subscriptions.getAll().filter(sub => subscriptions.isActive(sub.userId)).length;
            
            const message = `
👥 <b>USER MANAGEMENT</b>
━━━━━━━━━━━━━━━━━━━━━━
<b>Total Users:</b> ${totalUsers}
<b>Active Users (7d):</b> ${activeUsers}
<b>Subscribed Users:</b> ${subscribedUsers}

Please select an action:
`;
            
            await ctx.reply(message, {
                parse_mode: 'HTML',
                reply_markup: {
                    inline_keyboard: [
                        [
                            { text: '📋 List Users', callback_data: 'list_users' },
                            { text: '🔍 Search User', callback_data: 'search_user' }
                        ],
                        [
                            { text: '🚫 Ban User', callback_data: 'ban_user' },
                            { text: '✅ Unban User', callback_data: 'unban_user' }
                        ],
                        [
                            { text: '🔙 Back to Owner Panel', callback_data: 'owner_panel' }
                        ]
                    ]
                }
            });
        } catch (error) {
            logger.error('Error in manage_users handler:', error);
            await ctx.reply('Error processing your request. Please try again.');
        }
    });
    
    // Broadcast handler
    bot.action('broadcast', async (ctx) => {
        if (ctx.from.id != config.owner) {
            return ctx.answerCbQuery('Only owner can access this feature!');
        }
        
        try {
            await ctx.deleteMessage();
            await ctx.reply(
                '📢 <b>Broadcast Message</b>\n\n' +
                'Please select broadcast type:',
                { 
                    parse_mode: 'HTML',
                    reply_markup: {
                        inline_keyboard: [
                            [
                                { text: '📝 Text', callback_data: 'broadcast_text' },
                                { text: '🖼️ Image', callback_data: 'broadcast_image' }
                            ],
                            [
                                { text: '🎥 Video', callback_data: 'broadcast_video' },
                                { text: '📁 File', callback_data: 'broadcast_file' }
                            ],
                            [
                                { text: '🔙 Back to Owner Panel', callback_data: 'owner_panel' }
                            ]
                        ]
                    }
                }
            );
        } catch (error) {
            logger.error('Error in broadcast handler:', error);
            await ctx.reply('Error processing your request. Please try again.');
        }
    });
    
    // Bot settings handler
    bot.action('bot_settings', async (ctx) => {
        if (ctx.from.id != config.owner) {
            return ctx.answerCbQuery('Only owner can access this feature!');
        }
        
        try {
            await ctx.deleteMessage();
            const botSettings = settings.get();
            
            const message = `
⚙️ <b>BOT SETTINGS</b>
━━━━━━━━━━━━━━━━━━━━━━
<b>Log Channel:</b> ${botSettings.logChannel || 'Not set'}
<b>Testimonial Channel:</b> ${botSettings.testimonialChannel || 'Not set'}
<b>Report Channel:</b> ${botSettings.reportChannel || 'Not set'}
<b>Register Channel:</b> ${botSettings.registerChannel || 'Not set'}
<b>Auto Backup:</b> ${botSettings.autoBackup ? '✅ Enabled' : '❌ Disabled'}
<b>Auto Clear Cache:</b> ${botSettings.autoClearCache ? '✅ Enabled' : '❌ Disabled'}
<b>Auto Notification:</b> ${botSettings.autoNotification ? '✅ Enabled' : '❌ Disabled'}
<b>Trial Duration:</b> ${botSettings.trialHours || config.defaultTrialHours} hours

Select setting to change:
`;
            
            await ctx.reply(message, {
                parse_mode: 'HTML',
                reply_markup: keyboard.botSettingsKeyboard(botSettings)
            });
        } catch (error) {
            logger.error('Error in bot_settings handler:', error);
            await ctx.reply('Error processing your request. Please try again.');
        }
    });
    
    // Premium features handler
    bot.action('premium_features', async (ctx) => {
        if (ctx.from.id != config.owner) {
            return ctx.answerCbQuery('Only owner can access this feature!');
        }
        
        try {
            await ctx.deleteMessage();
            
            const message = `
✨ <b>PREMIUM FEATURES</b>
━━━━━━━━━━━━━━━━━━━━━━
Select a premium feature to enable for UserBots:

<b>🎭 Premium Emojis</b> - Enable premium emoji support in messages
<b>🔄 Auto Update</b> - Automatically update group list before sending messages
<b>⏭️ Auto Skip</b> - Intelligently skip groups where bot can't send messages
<b>📝 Template Format</b> - Format messages with professional templates
`;
            
            await ctx.reply(message, {
                parse_mode: 'HTML',
                reply_markup: keyboard.premiumFeaturesKeyboard()
            });
        } catch (error) {
            logger.error('Error in premium_features handler:', error);
            await ctx.reply('Error processing your request. Please try again.');
        }
    });
    
    // Bot statistics handler
    bot.action('bot_statistics', async (ctx) => {
        if (ctx.from.id != config.owner) {
            return ctx.answerCbQuery('Only owner can access this feature!');
        }
        
        try {
            await ctx.deleteMessage();
            
            // Generate report
            await ctx.reply('Generating statistics report, please wait...');
            const reportPath = await report.generateWeeklyReport();
            
            if (!reportPath) {
                throw new Error('Failed to generate report');
            }
            
            // Send document
            await ctx.replyWithDocument({ source: reportPath });
            
            // Show menu again
            await ctx.reply('📊 <b>Statistics Report</b>\n\nHere is the detailed statistics report.', {
                parse_mode: 'HTML',
                reply_markup: keyboard.backButton('owner_panel')
            });
        } catch (error) {
            logger.error('Error in bot_statistics handler:', error);
            await ctx.reply('Error generating statistics report. Please try again.', {
                reply_markup: keyboard.backButton('owner_panel')
            });
        }
    });
    
    // Log Channel setting handler
    bot.action('set_log_channel', async (ctx) => {
        if (ctx.from.id != config.owner) {
            return ctx.answerCbQuery('Only owner can access this feature!');
        }
        
        try {
            await ctx.deleteMessage();
            await ctx.reply(
                '📋 <b>Set Log Channel</b>\n\n' +
                'Please send the channel ID where bot logs should be sent.\n' +
                'Format: <code>-100123456789</code>\n\n' +
                'Or type /cancel to cancel.',
                { 
                    parse_mode: 'HTML',
                    reply_markup: keyboard.backButton('bot_settings')
                }
            );
            
            // Set conversation state
            bot.context.userStates = bot.context.userStates || {};
            bot.context.userStates[ctx.from.id] = {
                action: 'set_log_channel',
                step: 'waiting_channel_id'
            };
        } catch (error) {
            logger.error('Error in set_log_channel handler:', error);
            await ctx.reply('Error processing your request. Please try again.');
        }
    });
    
    // Testimonial Channel setting handler
    bot.action('set_testimonial_channel', async (ctx) => {
        if (ctx.from.id != config.owner) {
            return ctx.answerCbQuery('Only owner can access this feature!');
        }
        
        try {
            await ctx.deleteMessage();
            await ctx.reply(
                '💬 <b>Set Testimonial Channel</b>\n\n' +
                'Please send the channel username or ID where testimonials are posted.\n' +
                'Format: <code>@channel_username</code> or <code>-100123456789</code>\n\n' +
                'Or type /cancel to cancel.',
                { 
                    parse_mode: 'HTML',
                    reply_markup: keyboard.backButton('bot_settings')
                }
            );
            
            // Set conversation state
            bot.context.userStates = bot.context.userStates || {};
            bot.context.userStates[ctx.from.id] = {
                action: 'set_testimonial_channel',
                step: 'waiting_channel_id'
            };
        } catch (error) {
            logger.error('Error in set_testimonial_channel handler:', error);
            await ctx.reply('Error processing your request. Please try again.');
        }
    });
    
    // Report Channel setting handler
    bot.action('set_report_channel', async (ctx) => {
        if (ctx.from.id != config.owner) {
            return ctx.answerCbQuery('Only owner can access this feature!');
        }
        
        try {
            await ctx.deleteMessage();
            await ctx.reply(
                '📝 <b>Set Report Channel</b>\n\n' +
                'Please send the channel ID where user reports should be sent.\n' +
                'Format: <code>-100123456789</code>\n\n' +
                'Or type /cancel to cancel.',
                { 
                    parse_mode: 'HTML',
                    reply_markup: keyboard.backButton('bot_settings')
                }
            );
            
            // Set conversation state
            bot.context.userStates = bot.context.userStates || {};
            bot.context.userStates[ctx.from.id] = {
                action: 'set_report_channel',
                step: 'waiting_channel_id'
            };
        } catch (error) {
            logger.error('Error in set_report_channel handler:', error);
            await ctx.reply('Error processing your request. Please try again.');
        }
    });
    
    // Register Channel setting handler
    bot.action('set_register_channel', async (ctx) => {
        if (ctx.from.id != config.owner) {
            return ctx.answerCbQuery('Only owner can access this feature!');
        }
        
        try {
            await ctx.deleteMessage();
            await ctx.reply(
                '📊 <b>Set Register Channel</b>\n\n' +
                'Please send the channel ID where new registrations should be logged.\n' +
                'Format: <code>-100123456789</code>\n\n' +
                'Or type /cancel to cancel.',
                { 
                    parse_mode: 'HTML',
                    reply_markup: keyboard.backButton('bot_settings')
                }
            );
            
            // Set conversation state
            bot.context.userStates = bot.context.userStates || {};
            bot.context.userStates[ctx.from.id] = {
                action: 'set_register_channel',
                step: 'waiting_channel_id'
            };
        } catch (error) {
            logger.error('Error in set_register_channel handler:', error);
            await ctx.reply('Error processing your request. Please try again.');
        }
    });
    
    // Toggle auto backup handler
    bot.action('toggle_auto_backup', async (ctx) => {
        if (ctx.from.id != config.owner) {
            return ctx.answerCbQuery('Only owner can access this feature!');
        }
        
        try {
            const botSettings = settings.get();
            const newValue = !botSettings.autoBackup;
            
            settings.update({ autoBackup: newValue });
            
            await ctx.answerCbQuery(`Auto Backup ${newValue ? 'Enabled' : 'Disabled'}`);
            
            // Reload settings page
            await ctx.deleteMessage();
            const updatedSettings = settings.get();
            
            const message = `
⚙️ <b>BOT SETTINGS</b>
━━━━━━━━━━━━━━━━━━━━━━
<b>Log Channel:</b> ${updatedSettings.logChannel || 'Not set'}
<b>Testimonial Channel:</b> ${updatedSettings.testimonialChannel || 'Not set'}
<b>Report Channel:</b> ${updatedSettings.reportChannel || 'Not set'}
<b>Register Channel:</b> ${updatedSettings.registerChannel || 'Not set'}
<b>Auto Backup:</b> ${updatedSettings.autoBackup ? '✅ Enabled' : '❌ Disabled'}
<b>Auto Clear Cache:</b> ${updatedSettings.autoClearCache ? '✅ Enabled' : '❌ Disabled'}
<b>Auto Notification:</b> ${updatedSettings.autoNotification ? '✅ Enabled' : '❌ Disabled'}
<b>Trial Duration:</b> ${updatedSettings.trialHours || config.defaultTrialHours} hours

Select setting to change:
`;
            
            await ctx.reply(message, {
                parse_mode: 'HTML',
                reply_markup: keyboard.botSettingsKeyboard(updatedSettings)
            });
        } catch (error) {
            logger.error('Error in toggle_auto_backup handler:', error);
            await ctx.reply('Error processing your request. Please try again.');
        }
    });
    
    // Toggle auto clear cache handler
    bot.action('toggle_auto_clear_cache', async (ctx) => {
        if (ctx.from.id != config.owner) {
            return ctx.answerCbQuery('Only owner can access this feature!');
        }
        
        try {
            const botSettings = settings.get();
            const newValue = !botSettings.autoClearCache;
            
            settings.update({ autoClearCache: newValue });
            
            await ctx.answerCbQuery(`Auto Clear Cache ${newValue ? 'Enabled' : 'Disabled'}`);
            
            // Reload settings page
            await ctx.deleteMessage();
            const updatedSettings = settings.get();
            
            const message = `
⚙️ <b>BOT SETTINGS</b>
━━━━━━━━━━━━━━━━━━━━━━
<b>Log Channel:</b> ${updatedSettings.logChannel || 'Not set'}
<b>Testimonial Channel:</b> ${updatedSettings.testimonialChannel || 'Not set'}
<b>Report Channel:</b> ${updatedSettings.reportChannel || 'Not set'}
<b>Register Channel:</b> ${updatedSettings.registerChannel || 'Not set'}
<b>Auto Backup:</b> ${updatedSettings.autoBackup ? '✅ Enabled' : '❌ Disabled'}
<b>Auto Clear Cache:</b> ${updatedSettings.autoClearCache ? '✅ Enabled' : '❌ Disabled'}
<b>Auto Notification:</b> ${updatedSettings.autoNotification ? '✅ Enabled' : '❌ Disabled'}
<b>Trial Duration:</b> ${updatedSettings.trialHours || config.defaultTrialHours} hours

Select setting to change:
`;
            
            await ctx.reply(message, {
                parse_mode: 'HTML',
                reply_markup: keyboard.botSettingsKeyboard(updatedSettings)
            });
        } catch (error) {
            logger.error('Error in toggle_auto_clear_cache handler:', error);
            await ctx.reply('Error processing your request. Please try again.');
        }
    });
    
    // Toggle auto notification handler
    bot.action('toggle_auto_notification', async (ctx) => {
        if (ctx.from.id != config.owner) {
            return ctx.answerCbQuery('Only owner can access this feature!');
        }
        
        try {
            const botSettings = settings.get();
            const newValue = !botSettings.autoNotification;
            
            settings.update({ autoNotification: newValue });
            
            await ctx.answerCbQuery(`Auto Notification ${newValue ? 'Enabled' : 'Disabled'}`);
            
            // Reload settings page
            await ctx.deleteMessage();
            const updatedSettings = settings.get();
            
            const message = `
⚙️ <b>BOT SETTINGS</b>
━━━━━━━━━━━━━━━━━━━━━━
<b>Log Channel:</b> ${updatedSettings.logChannel || 'Not set'}
<b>Testimonial Channel:</b> ${updatedSettings.testimonialChannel || 'Not set'}
<b>Report Channel:</b> ${updatedSettings.reportChannel || 'Not set'}
<b>Register Channel:</b> ${updatedSettings.registerChannel || 'Not set'}
<b>Auto Backup:</b> ${updatedSettings.autoBackup ? '✅ Enabled' : '❌ Disabled'}
<b>Auto Clear Cache:</b> ${updatedSettings.autoClearCache ? '✅ Enabled' : '❌ Disabled'}
<b>Auto Notification:</b> ${updatedSettings.autoNotification ? '✅ Enabled' : '❌ Disabled'}
<b>Trial Duration:</b> ${updatedSettings.trialHours || config.defaultTrialHours} hours

Select setting to change:
`;
            
            await ctx.reply(message, {
                parse_mode: 'HTML',
                reply_markup: keyboard.botSettingsKeyboard(updatedSettings)
            });
        } catch (error) {
            logger.error('Error in toggle_auto_notification handler:', error);
            await ctx.reply('Error processing your request. Please try again.');
        }
    });
    
    // Set trial duration handler
    bot.action('set_trial_duration', async (ctx) => {
        if (ctx.from.id != config.owner) {
            return ctx.answerCbQuery('Only owner can access this feature!');
        }
        
        try {
            await ctx.deleteMessage();
            await ctx.reply(
                '⏱️ <b>Set Trial Duration</b>\n\n' +
                'Please send the trial duration in hours.\n' +
                'Format: <code>6</code> (for 6 hours)\n\n' +
                'Or type /cancel to cancel.',
                { 
                    parse_mode: 'HTML',
                    reply_markup: keyboard.backButton('bot_settings')
                }
            );
            
            // Set conversation state
            bot.context.userStates = bot.context.userStates || {};
            bot.context.userStates[ctx.from.id] = {
                action: 'set_trial_duration',
                step: 'waiting_duration'
            };
        } catch (error) {
            logger.error('Error in set_trial_duration handler:', error);
            await ctx.reply('Error processing your request. Please try again.');
        }
    });
    
    // Premium feature selection handlers
    bot.action(/^premium_(emojis|update|skip|format)$/, async (ctx) => {
        if (ctx.from.id != config.owner) {
            return ctx.answerCbQuery('Only owner can access this feature!');
        }
        
        try {
            const feature = ctx.match[1];
            
            // Get all userbots
            const allUserbots = userbots.getAll();
            
            if (allUserbots.length === 0) {
                await ctx.answerCbQuery('No UserBots available');
                return;
            }
            
            await ctx.deleteMessage();
            
            const featureNames = {
                'emojis': 'Premium Emojis',
                'update': 'Auto Update',
                'skip': 'Auto Skip',
                'format': 'Template Format'
            };
            
            await ctx.reply(
                `✨ <b>Set ${featureNames[feature]}</b>\n\n` +
                'Please select a UserBot to apply this premium feature:',
                {
                    parse_mode: 'HTML',
                    reply_markup: keyboard.userbotSelectionKeyboard(allUserbots, `set_premium_${feature}`)
                }
            );
        } catch (error) {
            logger.error(`Error in premium_${ctx.match[1]} handler:`, error);
            await ctx.reply('Error processing your request. Please try again.');
        }
    });
    
    // Set premium feature for userbot
    bot.action(/^set_premium_(emojis|update|skip|format)_(.+)$/, async (ctx) => {
        if (ctx.from.id != config.owner) {
            return ctx.answerCbQuery('Only owner can access this feature!');
        }
        
        try {
            const feature = ctx.match[1];
            const userbotId = ctx.match[2];
            
            const bot = userbots.get(userbotId);
            
            if (!bot) {
                await ctx.answerCbQuery('UserBot not found');
                return;
            }
            
            const featureKey = {
                'emojis': 'premiumEmojis',
                'update': 'autoUpdate',
                'skip': 'autoSkip',
                'format': 'templateFormat'
            }[feature];
            
            const isEnabled = bot.premium[featureKey];
            
            const featureNames = {
                'emojis': 'Premium Emojis',
                'update': 'Auto Update',
                'skip': 'Auto Skip',
                'format': 'Template Format'
            };
            
            await ctx.deleteMessage();
            await ctx.reply(
                `✨ <b>${featureNames[feature]}</b>\n\n` +
                `UserBot: <b>${bot.username || bot.phoneNumber || 'Unknown'}</b>\n` +
                `Status: <b>${isEnabled ? 'Enabled ✅' : 'Disabled ❌'}</b>\n\n` +
                'Toggle this feature:',
                {
                    parse_mode: 'HTML',
                    reply_markup: keyboard.userbotPremiumToggleKeyboard(userbotId, feature, isEnabled)
                }
            );
        } catch (error) {
            logger.error(`Error in set_premium_${ctx.match[1]} handler:`, error);
            await ctx.reply('Error processing your request. Please try again.');
        }
    });
    
    // Toggle premium feature
    bot.action(/^toggle_premium_(emojis|update|skip|format)_(.+)_([01])$/, async (ctx) => {
        if (ctx.from.id != config.owner) {
            return ctx.answerCbQuery('Only owner can access this feature!');
        }
        
        try {
            const feature = ctx.match[1];
            const userbotId = ctx.match[2];
            const newValue = ctx.match[3] === '1';
            
            const featureKey = {
                'emojis': 'premiumEmojis',
                'update': 'autoUpdate',
                'skip': 'autoSkip',
                'format': 'templateFormat'
            }[feature];
            
            const featureNames = {
                'emojis': 'Premium Emojis',
                'update': 'Auto Update',
                'skip': 'Auto Skip',
                'format': 'Template Format'
            };
            
            const success = userbots.setPremiumFeature(userbotId, featureKey, newValue);
            
            if (!success) {
                await ctx.answerCbQuery('Failed to update premium feature');
                return;
            }
            
            await ctx.answerCbQuery(`${featureNames[feature]} ${newValue ? 'enabled' : 'disabled'}`);
            
            const bot = userbots.get(userbotId);
            
            await ctx.deleteMessage();
            await ctx.reply(
                `✨ <b>${featureNames[feature]}</b>\n\n` +
                `UserBot: <b>${bot.username || bot.phoneNumber || 'Unknown'}</b>\n` +
                `Status: <b>${newValue ? 'Enabled ✅' : 'Disabled ❌'}</b>\n\n` +
                'Toggle this feature:',
                {
                    parse_mode: 'HTML',
                    reply_markup: keyboard.userbotPremiumToggleKeyboard(userbotId, feature, newValue)
                }
            );
        } catch (error) {
            logger.error(`Error in toggle_premium_${ctx.match[1]} handler:`, error);
            await ctx.reply('Error processing your request. Please try again.');
        }
    });
    
    // List users handler
    bot.action('list_users', async (ctx) => {
        if (ctx.from.id != config.owner) {
            return ctx.answerCbQuery('Only owner can access this feature!');
        }
        
        try {
            await ctx.deleteMessage();
            
            const allUsers = users.getAll();
            
            if (allUsers.length === 0) {
                await ctx.reply('No users found.', {
                    reply_markup: keyboard.backButton('manage_users')
                });
                return;
            }
            
            // Paginate results
            const pageSize = 10;
            const pages = Math.ceil(allUsers.length / pageSize);
            
            const showPage = async (page = 1) => {
                const start = (page - 1) * pageSize;
                const end = start + pageSize;
                const pageUsers = allUsers.slice(start, end);
                
                let message = `👥 <b>USER LIST (Page ${page}/${pages})</b>\n\n`;
                
                for (const user of pageUsers) {
                    const sub = subscriptions.get(user.id);
                    const isActive = sub && subscriptions.isActive(user.id);
                    
                    message += `<b>ID:</b> ${user.id}\n`;
                    message += `<b>Username:</b> ${user.username || 'None'}\n`;
                    message += `<b>Name:</b> ${user.firstName || ''} ${user.lastName || ''}\n`;
                    message += `<b>Registered:</b> ${new Date(user.registeredAt).toLocaleDateString()}\n`;
                    message += `<b>Status:</b> ${isActive ? (sub.isTrial ? '🔹 Trial' : '💎 Paid') : '❌ No Subscription'}\n\n`;
                }
                
                // Keyboard for pagination
                const keyboard = {
                    inline_keyboard: [
                        []
                    ]
                };
                
                if (page > 1) {
                    keyboard.inline_keyboard[0].push({ 
                        text: '⬅️ Previous', 
                        callback_data: `list_users_page_${page - 1}` 
                    });
                }
                
                if (page < pages) {
                    keyboard.inline_keyboard[0].push({ 
                        text: 'Next ➡️', 
                        callback_data: `list_users_page_${page + 1}` 
                    });
                }
                
                keyboard.inline_keyboard.push([
                    { text: '🔙 Back', callback_data: 'manage_users' }
                ]);
                
                await ctx.reply(message, {
                    parse_mode: 'HTML',
                    reply_markup: keyboard
                });
            };
            
            // Show first page
            await showPage(1);
            
            // Handle pagination
            bot.action(/^list_users_page_(\d+)$/, async (ctx) => {
                if (ctx.from.id != config.owner) {
                    return ctx.answerCbQuery('Only owner can access this feature!');
                }
                
                try {
                    await ctx.deleteMessage();
                    const page = parseInt(ctx.match[1]);
                    await showPage(page);
                } catch (error) {
                    logger.error('Error in list_users_page handler:', error);
                    await ctx.reply('Error processing your request. Please try again.');
                }
            });
        } catch (error) {
            logger.error('Error in list_users handler:', error);
            await ctx.reply('Error processing your request. Please try again.');
        }
    });
    
    // Search user handler
    bot.action('search_user', async (ctx) => {
        if (ctx.from.id != config.owner) {
            return ctx.answerCbQuery('Only owner can access this feature!');
        }
        
        try {
            await ctx.deleteMessage();
            await ctx.reply(
                '🔍 <b>Search User</b>\n\n' +
                'Please send the user ID or username to search for.\n\n' +
                'Or type /cancel to cancel.',
                { 
                    parse_mode: 'HTML',
                    reply_markup: keyboard.backButton('manage_users')
                }
            );
            
            // Set conversation state
            bot.context.userStates = bot.context.userStates || {};
            bot.context.userStates[ctx.from.id] = {
                action: 'search_user',
                step: 'waiting_search_query'
            };
        } catch (error) {
            logger.error('Error in search_user handler:', error);
            await ctx.reply('Error processing your request. Please try again.');
        }
    });
    
    // Ban user handler
    bot.action('ban_user', async (ctx) => {
        if (ctx.from.id != config.owner) {
            return ctx.answerCbQuery('Only owner can access this feature!');
        }
        
        try {
            await ctx.deleteMessage();
            await ctx.reply(
                '🚫 <b>Ban User</b>\n\n' +
                'Please send the user ID to ban.\n\n' +
                'Or type /cancel to cancel.',
                { 
                    parse_mode: 'HTML',
                    reply_markup: keyboard.backButton('manage_users')
                }
            );
            
            // Set conversation state
            bot.context.userStates = bot.context.userStates || {};
            bot.context.userStates[ctx.from.id] = {
                action: 'ban_user',
                step: 'waiting_user_id'
            };
        } catch (error) {
            logger.error('Error in ban_user handler:', error);
            await ctx.reply('Error processing your request. Please try again.');
        }
    });
    
    // Unban user handler
    bot.action('unban_user', async (ctx) => {
        if (ctx.from.id != config.owner) {
            return ctx.answerCbQuery('Only owner can access this feature!');
        }
        
        try {
            await ctx.deleteMessage();
            await ctx.reply(
                '✅ <b>Unban User</b>\n\n' +
                'Please send the user ID to unban.\n\n' +
                'Or type /cancel to cancel.',
                { 
                    parse_mode: 'HTML',
                    reply_markup: keyboard.backButton('manage_users')
                }
            );
            
            // Set conversation state
            bot.context.userStates = bot.context.userStates || {};
            bot.context.userStates[ctx.from.id] = {
                action: 'unban_user',
                step: 'waiting_user_id'
            };
        } catch (error) {
            logger.error('Error in unban_user handler:', error);
            await ctx.reply('Error processing your request. Please try again.');
        }
    });
    
    // Broadcast text handler
    bot.action('broadcast_text', async (ctx) => {
        if (ctx.from.id != config.owner) {
            return ctx.answerCbQuery('Only owner can access this feature!');
        }
        
        try {
            await ctx.deleteMessage();
            await ctx.reply(
                '📝 <b>Broadcast Text</b>\n\n' +
                'Please send the text message you want to broadcast to all users.\n\n' +
                'You can use HTML formatting in your message.\n\n' +
                'Or type /cancel to cancel.',
                { 
                    parse_mode: 'HTML',
                    reply_markup: keyboard.backButton('broadcast')
                }
            );
            
            // Set conversation state
            bot.context.userStates = bot.context.userStates || {};
            bot.context.userStates[ctx.from.id] = {
                action: 'broadcast_text',
                step: 'waiting_broadcast_text'
            };
        } catch (error) {
            logger.error('Error in broadcast_text handler:', error);
            await ctx.reply('Error processing your request. Please try again.');
        }
    });
    
    // Broadcast image handler
    bot.action('broadcast_image', async (ctx) => {
        if (ctx.from.id != config.owner) {
            return ctx.answerCbQuery('Only owner can access this feature!');
        }
        
        try {
            await ctx.deleteMessage();
            await ctx.reply(
                '🖼️ <b>Broadcast Image</b>\n\n' +
                'Please send the image you want to broadcast to all users.\n' +
                'You can include a caption with the image.\n\n' +
                'Or type /cancel to cancel.',
                { 
                    parse_mode: 'HTML',
                    reply_markup: keyboard.backButton('broadcast')
                }
            );
            
            // Set conversation state
            bot.context.userStates = bot.context.userStates || {};
            bot.context.userStates[ctx.from.id] = {
                action: 'broadcast_image',
                step: 'waiting_broadcast_image'
            };
        } catch (error) {
            logger.error('Error in broadcast_image handler:', error);
            await ctx.reply('Error processing your request. Please try again.');
        }
    });
    
    // Broadcast video handler
    bot.action('broadcast_video', async (ctx) => {
        if (ctx.from.id != config.owner) {
            return ctx.answerCbQuery('Only owner can access this feature!');
        }
        
        try {
            await ctx.deleteMessage();
            await ctx.reply(
                '🎥 <b>Broadcast Video</b>\n\n' +
                'Please send the video you want to broadcast to all users.\n' +
                'You can include a caption with the video.\n\n' +
                'Or type /cancel to cancel.',
                { 
                    parse_mode: 'HTML',
                    reply_markup: keyboard.backButton('broadcast')
                }
            );
            
            // Set conversation state
            bot.context.userStates = bot.context.userStates || {};
            bot.context.userStates[ctx.from.id] = {
                action: 'broadcast_video',
                step: 'waiting_broadcast_video'
            };
        } catch (error) {
            logger.error('Error in broadcast_video handler:', error);
            await ctx.reply('Error processing your request. Please try again.');
        }
    });
    
    // Broadcast file handler
    bot.action('broadcast_file', async (ctx) => {
        if (ctx.from.id != config.owner) {
            return ctx.answerCbQuery('Only owner can access this feature!');
        }
        
        try {
            await ctx.deleteMessage();
            await ctx.reply(
                '📁 <b>Broadcast File</b>\n\n' +
                'Please send the file you want to broadcast to all users.\n' +
                'You can include a caption with the file.\n\n' +
                'Or type /cancel to cancel.',
                { 
                    parse_mode: 'HTML',
                    reply_markup: keyboard.backButton('broadcast')
                }
            );
            
            // Set conversation state
            bot.context.userStates = bot.context.userStates || {};
            bot.context.userStates[ctx.from.id] = {
                action: 'broadcast_file',
                step: 'waiting_broadcast_file'
            };
        } catch (error) {
            logger.error('Error in broadcast_file handler:', error);
            await ctx.reply('Error processing your request. Please try again.');
        }
    });
    
    // Process text message based on user state
    bot.on('text', async (ctx) => {
        // Skip non-owner messages in this handler
        if (ctx.from.id != config.owner) {
            return;
        }
        
        // Check for cancel command
        if (ctx.message.text === '/cancel') {
            bot.context.userStates = bot.context.userStates || {};
            const prevState = bot.context.userStates[ctx.from.id];
            
            if (prevState) {
                delete bot.context.userStates[ctx.from.id];
                
                await ctx.reply('Operation canceled.', {
                    reply_markup: keyboard.backButton('owner_panel')
                });
            }
            
            return;
        }
        
        // Check for user states
        bot.context.userStates = bot.context.userStates || {};
        const state = bot.context.userStates[ctx.from.id];
        
        if (!state) return;
        
        try {
            switch (state.action) {
                case 'add_userbot':
                    if (state.step === 'waiting_userbot_info') {
                        const parts = ctx.message.text.split('|');
                        
                        if (parts.length !== 5) {
                            await ctx.reply('Invalid format. Please use:\n<code>api_id|api_hash|phone_number|session_string|owner_id</code>', { parse_mode: 'HTML' });
                            return;
                        }
                        
                        const [apiId, apiHash, phoneNumber, session, ownerId] = parts;
                        
                        // Add userbot
                        const newUserbot = userbots.add({
                            apiId,
                            apiHash,
                            phoneNumber,
                            session,
                            ownerId,
                            username: null // This will be updated after initialization
                        });
                        
                        // Try to initialize
                        try {
                            const userbotClient = await userbot.initUserbot(newUserbot.id);
                            
                            // Update username
                            const me = await userbotClient.client.getMe();
                            userbots.update(newUserbot.id, {
                                username: me.username,
                                firstName: me.firstName,
                                lastName: me.lastName
                            });
                            
                            // Notify owner
                            await ctx.reply('✅ UserBot added successfully!', {
                                reply_markup: keyboard.backButton('owner_panel')
                            });
                            
                            // Notify the userbot owner if different from bot owner
                            if (ownerId != config.owner) {
                                try {
                                    await bot.telegram.sendMessage(ownerId, 
                                        '🤖 <b>New UserBot Added</b>\n\n' +
                                        'A new UserBot has been added to your account. ' +
                                        'You can now use it to send promotional messages.\n\n' +
                                        'Use /start to access your control panel.',
                                        { parse_mode: 'HTML' }
                                    );
                                } catch (notifyError) {
                                    logger.warn(`Failed to notify UserBot owner: ${notifyError.message}`);
                                }
                            }
                        } catch (error) {
                            logger.error('Error initializing UserBot:', error);
                            await ctx.reply('❌ Failed to initialize UserBot. Please check the session string and try again.', {
                                reply_markup: keyboard.backButton('owner_panel')
                            });
                        }
                        
                        // Clear state
                        delete bot.context.userStates[ctx.from.id];
                    }
                    break;
                    
                case 'add_subscription':
                    if (state.step === 'waiting_subscription_info') {
                        const parts = ctx.message.text.split('|');
                        
                        if (parts.length !== 2) {
                            await ctx.reply('Invalid format. Please use:\n<code>user_id|duration_days</code>', { parse_mode: 'HTML' });
                            return;
                        }
                        
                        const [userId, durationDays] = parts;
                        
                        // Check if user exists
                        const user = users.get(userId);
                        
                        if (!user) {
                            await ctx.reply('❌ User does not exist. Please add the user first.', {
                                reply_markup: keyboard.backButton('owner_panel')
                            });
                            return;
                        }
                        
                        // Add subscription
                        const success = subscriptions.addSubscription(userId, parseInt(durationDays));
                        
                        if (success) {
                            await ctx.reply(`✅ Subscription added successfully for user ${userId} for ${durationDays} days.`, {
                                reply_markup: keyboard.backButton('owner_panel')
                            });
                            
                            // Notify user
                            try {
                                await bot.telegram.sendMessage(userId, 
                                    '💎 <b>Subscription Activated</b>\n\n' +
                                    `Your subscription has been activated for ${durationDays} days!\n\n` +
                                    'You now have access to all premium features. ' +
                                    'Use /start to access your control panel.',
                                    { parse_mode: 'HTML' }
                                );
                                
                                // Post notification to testimonial channel if enabled
                                const botSettings = settings.get();
                                if (botSettings.autoNotification && botSettings.testimonialChannel) {
                                    await bot.telegram.sendMessage(botSettings.testimonialChannel,
                                        '🎉 <b>NEW SUBSCRIPTION</b> 🎉\n\n' +
                                        `User <a href="tg://user?id=${userId}">${user.firstName || 'User'}</a> has subscribed to our service for ${durationDays} days!\n\n` +
                                        '✅ Another satisfied customer using our promotion bot.',
                                        { parse_mode: 'HTML' }
                                    );
                                }
                            } catch (notifyError) {
                                logger.warn(`Failed to notify user about subscription: ${notifyError.message}`);
                            }
                        } else {
                            await ctx.reply('❌ Failed to add subscription. Please try again.', {
                                reply_markup: keyboard.backButton('owner_panel')
                            });
                        }
                        
                        // Clear state
                        delete bot.context.userStates[ctx.from.id];
                    }
                    break;
                    
                case 'extend_subscription':
                    if (state.step === 'waiting_extension_info') {
                        const parts = ctx.message.text.split('|');
                        
                        if (parts.length !== 2) {
                            await ctx.reply('Invalid format. Please use:\n<code>user_id|additional_days</code>', { parse_mode: 'HTML' });
                            return;
                        }
                        
                        const [userId, durationDays] = parts;
                        
                        // Check if user exists
                        const user = users.get(userId);
                        
                        if (!user) {
                            await ctx.reply('❌ User does not exist. Please add the user first.', {
                                reply_markup: keyboard.backButton('owner_panel')
                            });
                            return;
                        }
                        
                        // Add subscription (this will extend if one exists)
                        const success = subscriptions.addSubscription(userId, parseInt(durationDays));
                        
                        if (success) {
                            await ctx.reply(`✅ Subscription extended successfully for user ${userId} by ${durationDays} days.`, {
                                reply_markup: keyboard.backButton('owner_panel')
                            });
                            
                            // Notify user
                            try {
                                await bot.telegram.sendMessage(userId, 
                                    '💎 <b>Subscription Extended</b>\n\n' +
                                    `Your subscription has been extended by ${durationDays} days!\n\n` +
                                    'Thank you for your continued support. ' +
                                    'Use /start to access your control panel.',
                                    { parse_mode: 'HTML' }
                                );
                            } catch (notifyError) {
                                logger.warn(`Failed to notify user about subscription extension: ${notifyError.message}`);
                            }
                        } else {
                            await ctx.reply('❌ Failed to extend subscription. Please try again.', {
                                reply_markup: keyboard.backButton('owner_panel')
                            });
                        }
                        
                        // Clear state
                        delete bot.context.userStates[ctx.from.id];
                    }
                    break;
                    
                case 'set_log_channel':
                    if (state.step === 'waiting_channel_id') {
                        const channelId = ctx.message.text;
                        
                        // Check if the bot is a member of the channel
                        try {
                            await bot.telegram.getChatMember(channelId, bot.telegram.botInfo.id);
                            
                            // Update settings
                            settings.update({ logChannel: channelId });
                            
                            await ctx.reply(`✅ Log channel set to ${channelId} successfully.`, {
                                reply_markup: keyboard.backButton('bot_settings')
                            });
                        } catch (error) {
                            await ctx.reply('❌ Failed to set log channel. Make sure the bot is added to the channel and has permission to post messages.', {
                                reply_markup: keyboard.backButton('bot_settings')
                            });
                        }
                        
                        // Clear state
                        delete bot.context.userStates[ctx.from.id];
                    }
                    break;
                    
                case 'set_testimonial_channel':
                    if (state.step === 'waiting_channel_id') {
                        const channelId = ctx.message.text;
                        
                        // Update settings
                        settings.update({ testimonialChannel: channelId });
                        
                        await ctx.reply(`✅ Testimonial channel set to ${channelId} successfully.`, {
                            reply_markup: keyboard.backButton('bot_settings')
                        });
                        
                        // Clear state
                        delete bot.context.userStates[ctx.from.id];
                    }
                    break;
                    
                case 'set_report_channel':
                    if (state.step === 'waiting_channel_id') {
                        const channelId = ctx.message.text;
                        
                        // Check if the bot is a member of the channel
                        try {
                            await bot.telegram.getChatMember(channelId, bot.telegram.botInfo.id);
                            
                            // Update settings
                            settings.update({ reportChannel: channelId });
                            
                            await ctx.reply(`✅ Report channel set to ${channelId} successfully.`, {
                                reply_markup: keyboard.backButton('bot_settings')
                            });
                        } catch (error) {
                            await ctx.reply('❌ Failed to set report channel. Make sure the bot is added to the channel and has permission to post messages.', {
                                reply_markup: keyboard.backButton('bot_settings')
                            });
                        }
                        
                        // Clear state
                        delete bot.context.userStates[ctx.from.id];
                    }
                    break;
                    
                case 'set_register_channel':
                    if (state.step === 'waiting_channel_id') {
                        const channelId = ctx.message.text;
                        
                        // Check if the bot is a member of the channel
                        try {
                            await bot.telegram.getChatMember(channelId, bot.telegram.botInfo.id);
                            
                            // Update settings
                            settings.update({ registerChannel: channelId });
                            
                            await ctx.reply(`✅ Register channel set to ${channelId} successfully.`, {
                                reply_markup: keyboard.backButton('bot_settings')
                            });
                        } catch (error) {
                            await ctx.reply('❌ Failed to set register channel. Make sure the bot is added to the channel and has permission to post messages.', {
                                reply_markup: keyboard.backButton('bot_settings')
                            });
                        }
                        
                        // Clear state
                        delete bot.context.userStates[ctx.from.id];
                    }
                    break;
                    
                case 'set_trial_duration':
                    if (state.step === 'waiting_duration') {
                        const duration = parseInt(ctx.message.text);
                        
                        if (isNaN(duration) || duration <= 0) {
                            await ctx.reply('❌ Invalid duration. Please enter a positive number.', {
                                reply_markup: keyboard.backButton('bot_settings')
                            });
                            return;
                        }
                        
                        // Update settings
                        settings.update({ trialHours: duration });
                        
                        await ctx.reply(`✅ Trial duration set to ${duration} hours successfully.`, {
                            reply_markup: keyboard.backButton('bot_settings')
                        });
                        
                        // Clear state
                        delete bot.context.userStates[ctx.from.id];
                    }
                    break;
                    
                case 'search_user':
                    if (state.step === 'waiting_search_query') {
                        const query = ctx.message.text;
                        
                        // Search users
                        const allUsers = users.getAll();
                        const matchedUsers = allUsers.filter(user => 
                            user.id == query ||
                            (user.username && user.username.toLowerCase().includes(query.toLowerCase())) ||
                            (user.firstName && user.firstName.toLowerCase().includes(query.toLowerCase())) ||
                            (user.lastName && user.lastName.toLowerCase().includes(query.toLowerCase()))
                        );
                        
                        if (matchedUsers.length === 0) {
                            await ctx.reply('❌ No users found matching your query.', {
                                reply_markup: keyboard.backButton('manage_users')
                            });
                        } else {
                            let message = `🔍 <b>Search Results (${matchedUsers.length} users)</b>\n\n`;
                            
                            for (const user of matchedUsers) {
                                const sub = subscriptions.get(user.id);
                                const isActive = sub && subscriptions.isActive(user.id);
                                
                                message += `<b>ID:</b> ${user.id}\n`;
                                message += `<b>Username:</b> ${user.username || 'None'}\n`;
                                message += `<b>Name:</b> ${user.firstName || ''} ${user.lastName || ''}\n`;
                                message += `<b>Registered:</b> ${new Date(user.registeredAt).toLocaleDateString()}\n`;
                                message += `<b>Status:</b> ${isActive ? (sub.isTrial ? '🔹 Trial' : '💎 Paid') : '❌ No Subscription'}\n\n`;
                            }
                            
                            await ctx.reply(message, {
                                parse_mode: 'HTML',
                                reply_markup: keyboard.backButton('manage_users')
                            });
                        }
                        
                        // Clear state
                        delete bot.context.userStates[ctx.from.id];
                    }
                    break;
                    
                case 'ban_user':
                    if (state.step === 'waiting_user_id') {
                        const userId = ctx.message.text;
                        
                        // Check if user exists
                        const user = users.get(userId);
                        
                        if (!user) {
                            await ctx.reply('❌ User not found.', {
                                reply_markup: keyboard.backButton('manage_users')
                            });
                            return;
                        }
                        
                        // Ban user
                        users.update(userId, { isBanned: true });
                        
                        await ctx.reply(`✅ User ${userId} has been banned successfully.`, {
                            reply_markup: keyboard.backButton('manage_users')
                        });
                        
                        // Clear state
                        delete bot.context.userStates[ctx.from.id];
                    }
                    break;
                    
                case 'unban_user':
                    if (state.step === 'waiting_user_id') {
                        const userId = ctx.message.text;
                        
                        // Check if user exists
                        const user = users.get(userId);
                        
                        if (!user) {
                            await ctx.reply('❌ User not found.', {
                                reply_markup: keyboard.backButton('manage_users')
                            });
                            return;
                        }
                        
                        // Unban user
                        users.update(userId, { isBanned: false });
                        
                        await ctx.reply(`✅ User ${userId} has been unbanned successfully.`, {
                            reply_markup: keyboard.backButton('manage_users')
                        });
                        
                        // Clear state
                        delete bot.context.userStates[ctx.from.id];
                    }
                    break;
                    
                case 'broadcast_text':
                    if (state.step === 'waiting_broadcast_text') {
                        const text = ctx.message.text;
                        
                        // Confirm broadcast
                        await ctx.reply(
                            '📝 <b>Broadcast Preview</b>\n\n' +
                            'Here is a preview of your broadcast:\n' +
                            '━━━━━━━━━━━━━━━━━━━━━━\n\n' +
                            text + '\n\n' +
                            '━━━━━━━━━━━━━━━━━━━━━━\n\n' +
                            'Do you want to send this message to all users?',
                            {
                                parse_mode: 'HTML',
                                reply_markup: {
                                    inline_keyboard: [
                                        [
                                            { text: '✅ Yes, send it', callback_data: `confirm_broadcast_text` },
                                            { text: '❌ Cancel', callback_data: 'broadcast' }
                                        ]
                                    ]
                                }
                            }
                        );
                        
                        // Update state
                        state.step = 'waiting_confirmation';
                        state.broadcastText = text;
                    }
                    break;
                    
                default:
                    // Unknown state
                    delete bot.context.userStates[ctx.from.id];
            }
        } catch (error) {
            logger.error(`Error processing owner text message:`, error);
            await ctx.reply('An error occurred. Please try again.');
            delete bot.context.userStates[ctx.from.id];
        }
    });
    
    // Handle image uploads for broadcast
    bot.on('photo', async (ctx) => {
        // Skip non-owner messages
        if (ctx.from.id != config.owner) {
            return;
        }
        
        // Check for user states
        bot.context.userStates = bot.context.userStates || {};
        const state = bot.context.userStates[ctx.from.id];
        
        if (!state || state.action !== 'broadcast_image' || state.step !== 'waiting_broadcast_image') {
            return;
        }
        
        try {
            const photo = ctx.message.photo[ctx.message.photo.length - 1]; // Get highest resolution
            const fileId = photo.file_id;
            const caption = ctx.message.caption || '';
            
            // Confirm broadcast
            await ctx.reply(
                '🖼️ <b>Broadcast Preview</b>\n\n' +
                'Here is a preview of your broadcast:\n' +
                '━━━━━━━━━━━━━━━━━━━━━━\n\n' +
                `<i>[Image with caption: ${caption}]</i>\n\n` +
                '━━━━━━━━━━━━━━━━━━━━━━\n\n' +
                'Do you want to send this image to all users?',
                {
                    parse_mode: 'HTML',
                    reply_markup: {
                        inline_keyboard: [
                            [
                                { text: '✅ Yes, send it', callback_data: `confirm_broadcast_image` },
                                { text: '❌ Cancel', callback_data: 'broadcast' }
                            ]
                        ]
                    }
                }
            );
            
            // Update state
            state.step = 'waiting_confirmation';
            state.broadcastImage = {
                fileId,
                caption
            };
        } catch (error) {
            logger.error(`Error processing broadcast image:`, error);
            await ctx.reply('An error occurred. Please try again.');
            delete bot.context.userStates[ctx.from.id];
        }
    });
    
    // Handle video uploads for broadcast
    bot.on('video', async (ctx) => {
        // Skip non-owner messages
        if (ctx.from.id != config.owner) {
            return;
        }
        
        // Check for user states
        bot.context.userStates = bot.context.userStates || {};
        const state = bot.context.userStates[ctx.from.id];
        
        if (!state || state.action !== 'broadcast_video' || state.step !== 'waiting_broadcast_video') {
            return;
        }
        
        try {
            const fileId = ctx.message.video.file_id;
            const caption = ctx.message.caption || '';
            
            // Confirm broadcast
            await ctx.reply(
                '🎥 <b>Broadcast Preview</b>\n\n' +
                'Here is a preview of your broadcast:\n' +
                '━━━━━━━━━━━━━━━━━━━━━━\n\n' +
                `<i>[Video with caption: ${caption}]</i>\n\n` +
                '━━━━━━━━━━━━━━━━━━━━━━\n\n' +
                'Do you want to send this video to all users?',
                {
                    parse_mode: 'HTML',
                    reply_markup: {
                        inline_keyboard: [
                            [
                                { text: '✅ Yes, send it', callback_data: `confirm_broadcast_video` },
                                { text: '❌ Cancel', callback_data: 'broadcast' }
                            ]
                        ]
                    }
                }
            );
            
            // Update state
            state.step = 'waiting_confirmation';
            state.broadcastVideo = {
                fileId,
                caption
            };
        } catch (error) {
            logger.error(`Error processing broadcast video:`, error);
            await ctx.reply('An error occurred. Please try again.');
            delete bot.context.userStates[ctx.from.id];
        }
    });
    
    // Handle document uploads for broadcast
    bot.on('document', async (ctx) => {
        // Skip non-owner messages
        if (ctx.from.id != config.owner) {
            return;
        }
        
        // Check for user states
        bot.context.userStates = bot.context.userStates || {};
        const state = bot.context.userStates[ctx.from.id];
        
        if (!state || state.action !== 'broadcast_file' || state.step !== 'waiting_broadcast_file') {
            return;
        }
        
        try {
            const fileId = ctx.message.document.file_id;
            const fileName = ctx.message.document.file_name || 'document';
            const caption = ctx.message.caption || '';
            
            // Confirm broadcast
            await ctx.reply(
                '📁 <b>Broadcast Preview</b>\n\n' +
                'Here is a preview of your broadcast:\n' +
                '━━━━━━━━━━━━━━━━━━━━━━\n\n' +
                `<i>[File: ${fileName} with caption: ${caption}]</i>\n\n` +
                '━━━━━━━━━━━━━━━━━━━━━━\n\n' +
                'Do you want to send this file to all users?',
                {
                    parse_mode: 'HTML',
                    reply_markup: {
                        inline_keyboard: [
                            [
                                { text: '✅ Yes, send it', callback_data: `confirm_broadcast_file` },
                                { text: '❌ Cancel', callback_data: 'broadcast' }
                            ]
                        ]
                    }
                }
            );
            
            // Update state
            state.step = 'waiting_confirmation';
            state.broadcastFile = {
                fileId,
                fileName,
                caption
            };
        } catch (error) {
            logger.error(`Error processing broadcast file:`, error);
            await ctx.reply('An error occurred. Please try again.');
            delete bot.context.userStates[ctx.from.id];
        }
    });
    
    // Confirm broadcast handlers
    bot.action(/^confirm_broadcast_(text|image|video|file)$/, async (ctx) => {
        if (ctx.from.id != config.owner) {
            return ctx.answerCbQuery('Only owner can access this feature!');
        }
        
        const broadcastType = ctx.match[1];
        
        try {
            await ctx.answerCbQuery('Starting broadcast...');
            
            // Check for user states
            bot.context.userStates = bot.context.userStates || {};
            const state = bot.context.userStates[ctx.from.id];
            
            if (!state || state.step !== 'waiting_confirmation') {
                await ctx.reply('Broadcast session expired. Please try again.');
                return;
            }
            
            const allUsers = users.getAll();
            
            if (allUsers.length === 0) {
                await ctx.reply('No users to broadcast to.', {
                    reply_markup: keyboard.backButton('owner_panel')
                });
                return;
            }
            
            // Start broadcast with progress updates
            await ctx.deleteMessage();
            
            const progressMsg = await ctx.reply(
                '📢 <b>Broadcasting in progress</b>\n\n' +
                'Status: 0/' + allUsers.length + ' sent\n' +
                'Progress: 0%\n\n' +
                'Please wait...',
                { parse_mode: 'HTML' }
            );
            
            let successCount = 0;
            let failCount = 0;
            
            for (let i = 0; i < allUsers.length; i++) {
                const user = allUsers[i];
                
                try {
                    switch (broadcastType) {
                        case 'text':
                            await bot.telegram.sendMessage(user.id, state.broadcastText, { parse_mode: 'HTML' });
                            break;
                        case 'image':
                            await bot.telegram.sendPhoto(user.id, state.broadcastImage.fileId, {
                                caption: state.broadcastImage.caption,
                                parse_mode: 'HTML'
                            });
                            break;
                        case 'video':
                            await bot.telegram.sendVideo(user.id, state.broadcastVideo.fileId, {
                                caption: state.broadcastVideo.caption,
                                parse_mode: 'HTML'
                            });
                            break;
                        case 'file':
                            await bot.telegram.sendDocument(user.id, state.broadcastFile.fileId, {
                                caption: state.broadcastFile.caption,
                                parse_mode: 'HTML'
                            });
                            break;
                    }
                    
                    successCount++;
                } catch (error) {
                    failCount++;
                    logger.warn(`Failed to send broadcast to user ${user.id}: ${error.message}`);
                }
                
                // Update progress every 10 users or at the end
                if (i % 10 === 0 || i === allUsers.length - 1) {
                    const progress = Math.floor((i + 1) / allUsers.length * 100);
                    const progressBar = '█'.repeat(Math.floor(progress / 5)) + '░'.repeat(20 - Math.floor(progress / 5));
                    
                    try {
                        await bot.telegram.editMessageText(
                            ctx.chat.id,
                            progressMsg.message_id,
                            undefined,
                            '📢 <b>Broadcasting in progress</b>\n\n' +
                            `Status: ${i + 1}/${allUsers.length} processed\n` +
                            `Success: ${successCount} | Failed: ${failCount}\n` +
                            `Progress: ${progressBar} ${progress}%\n\n` +
                            'Please wait...',
                            { parse_mode: 'HTML' }
                        );
                    } catch (e) {
                        // Ignore edit message errors
                    }
                    
                    // Add a small delay to avoid hitting rate limits
                    await new Promise(resolve => setTimeout(resolve, 100));
                }
            }
            
            // Final status
            await bot.telegram.editMessageText(
                ctx.chat.id,
                progressMsg.message_id,
                undefined,
                '📢 <b>Broadcast Completed</b>\n\n' +
                `Total Users: ${allUsers.length}\n` +
                `✅ Success: ${successCount}\n` +
                `❌ Failed: ${failCount}\n\n` +
                `Completion time: ${new Date().toLocaleTimeString()}`,
                { 
                    parse_mode: 'HTML',
                    reply_markup: keyboard.backButton('owner_panel')
                }
            );
            
            // Clear state
            delete bot.context.userStates[ctx.from.id];
            
        } catch (error) {
            logger.error(`Error in confirm_broadcast handler:`, error);
            await ctx.reply('An error occurred during broadcast. Please try again.', {
                reply_markup: keyboard.backButton('owner_panel')
            });
            
            // Clear state
            bot.context.userStates = bot.context.userStates || {};
            delete bot.context.userStates[ctx.from.id];
        }
    });
};

module.exports = setupOwnerHandlers;
