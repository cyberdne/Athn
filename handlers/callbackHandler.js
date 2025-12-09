const { users, userbots, settings } = require('../database');
const keyboard = require('../utils/keyboard');
const userbot = require('../utils/userbot');
const logger = require('../utils/logger');
const config = require('../config');

// Setup callback handlers
const setupCallbackHandlers = (bot) => {
    // Main menu handler
    bot.action('main_menu', async (ctx) => {
        try {
            await ctx.deleteMessage();
            
            const welcomeMsg = `
🚀 <b>Jaseb Promotion Bot</b>
━━━━━━━━━━━━━━━━━━━━━━

Welcome to the most powerful tool for promoting your content across Telegram groups and channels.

Please select an option below:
`;
            
            await ctx.reply(welcomeMsg, {
                parse_mode: 'HTML',
                reply_markup: keyboard.mainKeyboard(ctx.from.id)
            });
        } catch (error) {
            logger.error('Error in main_menu callback:', error);
            await ctx.answerCbQuery('An error occurred. Please try again.');
        }
    });
    
    // Owner panel handler
    bot.action('owner_panel', async (ctx) => {
        if (ctx.from.id != config.owner) {
            return ctx.answerCbQuery('Only owner can access this feature!');
        }
        
        try {
            await ctx.deleteMessage();
            
            const ownerMsg = `
👑 <b>OWNER CONTROL PANEL</b>
━━━━━━━━━━━━━━━━━━━━━━

Welcome to your control panel. From here, you can manage all aspects of your bot.

<b>UserBot Management</b>
• Add new UserBots
• Configure premium features

<b>User Management</b>
• Add/extend subscriptions
• Manage registered users

<b>Bot Settings</b>
• Configure channels and notifications
• Set up automatic backup and maintenance

<b>Communications</b>
• Send broadcast messages to all users

Select an option below to proceed:
`;
            
            await ctx.reply(ownerMsg, {
                parse_mode: 'HTML',
                reply_markup: keyboard.ownerPanelKeyboard()
            });
        } catch (error) {
            logger.error('Error in owner_panel callback:', error);
            await ctx.answerCbQuery('An error occurred. Please try again.');
        }
    });
    
    // Give trial to user who reported bug
    bot.action(/^give_trial_(\d+)$/, async (ctx) => {
        if (ctx.from.id != config.owner) {
            return ctx.answerCbQuery('Only owner can perform this action!');
        }
        
        try {
            const userId = ctx.match[1];
            
            // Add trial subscription
            const subscriptions = require('../database').subscriptions;
            const success = subscriptions.claimTrial(userId);
            
            if (success) {
                await ctx.answerCbQuery('Trial subscription added successfully!');
                
                // Update button to show granted
                await ctx.editMessageReplyMarkup({
                    inline_keyboard: [
                        [
                            { text: '✅ Trial Granted', callback_data: 'no_action' }
                        ]
                    ]
                });
                
                // Notify user
                try {
                    const botSettings = settings.get();
                    const trialHours = botSettings.trialHours || config.defaultTrialHours;
                    
                    await bot.telegram.sendMessage(
                        userId,
                        `🎁 <b>FREE TRIAL ACTIVATED</b>\n\n` +
                        `Thank you for reporting a bug! As a token of our appreciation, we have activated a ${trialHours}-hour free trial for you.\n\n` +
                        `Use /start to access your control panel and try our promotion services!`,
                        { parse_mode: 'HTML' }
                    );
                } catch (notifyError) {
                    logger.warn(`Failed to notify user about trial grant: ${notifyError.message}`);
                }
            } else {
                await ctx.answerCbQuery('Failed to add trial subscription.');
            }
        } catch (error) {
            logger.error('Error in give_trial callback:', error);
            await ctx.answerCbQuery('An error occurred. Please try again.');
        }
    });
    
    // No action handler (for display-only buttons)
    bot.action('no_action', (ctx) => ctx.answerCbQuery());
};

module.exports = setupCallbackHandlers;
