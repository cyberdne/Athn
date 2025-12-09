const { users, userbots, settings, subscriptions } = require('../database');
const keyboard = require('../utils/keyboard');
const userbot = require('../utils/userbot');
const logger = require('../utils/logger');
const config = require('../config');

// Setup user handlers
const setupUserHandlers = (bot) => {
    // Start command
    bot.start(async (ctx) => {
        try {
            // Get or create user
            const userId = ctx.from.id;
            const existingUser = users.get(userId);
            
            if (!existingUser) {
                // New user, register
                const newUser = {
                    id: userId,
                    username: ctx.from.username,
                    firstName: ctx.from.first_name,
                    lastName: ctx.from.last_name,
                    isAdmin: userId == config.owner,
                    isBanned: false
                };
                
                users.add(newUser);
                
                // Notify register channel
                const botSettings = settings.get();
                if (botSettings.registerChannel) {
                    try {
                        await bot.telegram.sendMessage(
                            botSettings.registerChannel,
                            `📝 <b>New User Registered</b>\n\n` +
                            `ID: <code>${userId}</code>\n` +
                            `Username: ${newUser.username ? '@' + newUser.username : 'None'}\n` +
                            `Name: ${newUser.firstName || ''} ${newUser.lastName || ''}\n` +
                            `Date: ${new Date().toISOString()}\n\n` +
                            `Total users: ${users.getAll().length}`,
                            { parse_mode: 'HTML' }
                        );
                    } catch (error) {
                        logger.warn('Failed to send registration notification:', error);
                    }
                }
            } else {
                // Update existing user info
                users.update(userId, {
                    username: ctx.from.username,
                    firstName: ctx.from.first_name,
                    lastName: ctx.from.last_name
                });
            }
            
            // Welcome message
            const welcomeMsg = `
🚀 <b>Welcome to Jaseb Promotion Bot!</b> 
━━━━━━━━━━━━━━━━━━━━━━

The most powerful tool for promoting your content across Telegram groups and channels.

<b>What can you do with Jaseb Bot?</b>
• Send promotional messages to multiple groups
• Automatically join groups with invitation links
• Control distribution speed and message format
• Track success rates and statistics

${existingUser ? '' : '<b>🎉 You have been successfully registered!</b>\n'}

Please select an option below:
`;
            
            await ctx.reply(welcomeMsg, {
                parse_mode: 'HTML',
                reply_markup: keyboard.mainKeyboard(userId)
            });
        } catch (error) {
            logger.error('Error in start command:', error);
            await ctx.reply('An error occurred. Please try again by typing /start');
        }
    });
    
    // Features information
    bot.action('features', async (ctx) => {
        try {
            await ctx.deleteMessage();
            
            const featuresMsg = `
✨ <b>JASEB BOT FEATURES</b>
━━━━━━━━━━━━━━━━━━━━━━

<b>🤖 UserBot Control</b>
Control your userbot to distribute promotional content across multiple Telegram groups and channels.

<b>🔄 Auto-Distribution</b>
Set up automatic message distribution with customizable delays and formats.

<b>✨ Premium Benefits</b>
• Premium emoji support
• Automatic group list updates
• Smart group filtering
• Professional message templates

<b>💰 Pricing</b>
Check out our affordable subscription plans to access all premium features.

Select a feature to learn more:
`;
            
            await ctx.reply(featuresMsg, {
                parse_mode: 'HTML',
                reply_markup: keyboard.featuresKeyboard()
            });
        } catch (error) {
            logger.error('Error in features action:', error);
            await ctx.reply('An error occurred. Please try again.');
        }
    });
    
    // Feature details
    bot.action(/^feature_(userbot_control|auto_distribution|premium|pricing)$/, async (ctx) => {
        try {
            const featureType = ctx.match[1];
            await ctx.deleteMessage();
            
            let message = '';
            
            switch (featureType) {
                case 'userbot_control':
                    message = `
🤖 <b>USERBOT CONTROL</b>
━━━━━━━━━━━━━━━━━━━━━━

With our UserBot control panel, you can:

<b>▶️ Start/Stop Distribution</b>
Begin or halt your promotional campaign with a single click.

<b>✏️ Set Message Content</b>
Configure the text, images, or videos you want to distribute.

<b>⏱️ Set Distribution Delay</b>
Control how frequently messages are sent to avoid rate limits.

<b>📥 Auto Join Groups</b>
Automatically join new groups from invitation links in target channels.

<b>📊 View Statistics</b>
Track success rates, failed attempts, and estimated completion times.

<b>🔄 Configure Send Mode</b>
Choose between forwarding or copy/paste modes, and instant or sequential distribution.
`;
                    break;
                    
                case 'auto_distribution':
                    message = `
🔄 <b>AUTO-DISTRIBUTION</b>
━━━━━━━━━━━━━━━━━━━━━━

Our automated distribution system offers:

<b>📝 Message Format Options</b>
• Plain text with formatting
• Images with captions
• Videos with descriptions
• Files with information

<b>⚙️ Distribution Modes</b>
• <b>Forward mode:</b> Forward messages from a source
• <b>Copy/paste mode:</b> Send as new messages

<b>📊 Distribution Types</b>
• <b>Instant:</b> Send to multiple groups simultaneously
• <b>Per Group:</b> Send one by one with controlled delays

<b>🔍 Smart Filtering</b>
Automatically skip groups where sending fails to optimize distribution.

<b>⏱️ Scheduling</b>
Set custom delays between messages to avoid spam detection.
`;
                    break;
                    
                case 'premium':
                    message = `
💎 <b>PREMIUM BENEFITS</b>
━━━━━━━━━━━━━━━━━━━━━━

Upgrade to premium to unlock these powerful features:

<b>🎭 Premium Emoji Support</b>
Use premium Telegram emojis in your messages for more engaging content.

<b>🔄 Automatic Updates</b>
Your group list is automatically updated before each distribution cycle.

<b>⏭️ Smart Group Skipping</b>
Intelligent system detects and skips groups where messages can't be sent.

<b>📝 Professional Templates</b>
Enhance your messages with professional formatting and layouts.

<b>📊 Advanced Statistics</b>
Detailed reports on distribution performance and engagement.

<b>⚡ Priority Support</b>
Get faster responses and dedicated assistance from our team.
`;
                    break;
                    
                case 'pricing':
                    message = `
💰 <b>SUBSCRIPTION PLANS</b>
━━━━━━━━━━━━━━━━━━━━━━

Choose the plan that fits your needs:

<b>🔹 Trial Plan</b>
• Duration: ${settings.get().trialHours || config.defaultTrialHours} hours
• Basic features access
• Limited distribution speed
• Available once every 30 days
• <b>Price:</b> FREE

<b>💎 Premium Plan</b>
• Full feature access
• Unlimited distribution
• All premium benefits
• Priority support
• Multiple UserBot support
• <b>Price:</b> Contact admin for current rates

<b>🌟 Custom Solutions</b>
Need something special? Contact our admin for custom plans tailored to your specific requirements.

To subscribe or learn more, contact our admin:
`;
                    break;
            }
            
            await ctx.reply(message, {
                parse_mode: 'HTML',
                reply_markup: keyboard.backButton('features')
            });
        } catch (error) {
            logger.error(`Error in feature_${ctx.match[1]} action:`, error);
            await ctx.reply('An error occurred. Please try again.');
        }
    });
    
    // Contact admin
    bot.action('contact_admin', async (ctx) => {
        try {
            await ctx.deleteMessage();
            
            const adminMsg = `
👨‍💼 <b>CONTACT ADMINISTRATOR</b>
━━━━━━━━━━━━━━━━━━━━━━

Need help or want to subscribe to our services? Contact our administrator for assistance.

<b>👤 Admin:</b> <a href="tg://user?id=${config.owner}">Admin</a>

<b>💬 Subscription Inquiries:</b>
• Premium plans pricing
• Custom solutions
• Payment methods
• Feature requests

<b>🛠️ Technical Support:</b>
• Setup assistance
• Troubleshooting
• Bug reports
• Feature tutorials

Click the button below to start a conversation with our admin.
`;
            
            await ctx.reply(adminMsg, {
                parse_mode: 'HTML',
                reply_markup: {
                    inline_keyboard: [
                        [
                            { text: '💬 Message Admin', url: `tg://user?id=${config.owner}` }
                        ],
                        [
                            { text: '🔙 Back to Main Menu', callback_data: 'main_menu' }
                        ]
                    ]
                }
            });
        } catch (error) {
            logger.error('Error in contact_admin action:', error);
            await ctx.reply('An error occurred. Please try again.');
        }
    });
    
    // Testimonials
    bot.action('testimonials', async (ctx) => {
        try {
            await ctx.deleteMessage();
            
            const botSettings = settings.get();
            const testimonialChannel = botSettings.testimonialChannel;
            
            if (!testimonialChannel) {
                await ctx.reply(
                    '💬 <b>TESTIMONIALS</b>\n\n' +
                    'Our testimonial channel has not been set up yet. Please check back later or contact the admin.',
                    {
                        parse_mode: 'HTML',
                        reply_markup: keyboard.backButton('main_menu')
                    }
                );
                return;
            }
            
            const testimonialMsg = `
💬 <b>USER TESTIMONIALS</b>
━━━━━━━━━━━━━━━━━━━━━━

Check out what our users say about Jaseb Bot!

Join our testimonial channel to see real success stories from users who have boosted their reach using our promotion services.

Click the button below to visit our testimonial channel.
`;
            
            await ctx.reply(testimonialMsg, {
                parse_mode: 'HTML',
                reply_markup: {
                    inline_keyboard: [
                        [
                            { 
                                text: '💬 View Testimonials', 
                                url: testimonialChannel.startsWith('@') ? 
                                    `https://t.me/${testimonialChannel.substring(1)}` : 
                                    `https://t.me/c/${testimonialChannel.replace('-100', '')}`
                            }
                        ],
                        [
                            { text: '🔙 Back to Main Menu', callback_data: 'main_menu' }
                        ]
                    ]
                }
            });
        } catch (error) {
            logger.error('Error in testimonials action:', error);
            await ctx.reply('An error occurred. Please try again.');
        }
    });
    
    // Report bug
    bot.action('report_bug', async (ctx) => {
        try {
            await ctx.deleteMessage();
            
            const reportMsg = `
🐞 <b>REPORT A BUG</b>
━━━━━━━━━━━━━━━━━━━━━━

Found an issue with our bot? We appreciate your feedback!

Please describe the bug in detail, including:
• What you were trying to do
• What happened instead
• Any error messages you received
• Steps to reproduce the issue

Type your report below or /cancel to go back.
`;
            
            await ctx.reply(reportMsg, {
                parse_mode: 'HTML',
                reply_markup: keyboard.backButton('main_menu')
            });
            
            // Set conversation state
            bot.context.userStates = bot.context.userStates || {};
            bot.context.userStates[ctx.from.id] = {
                action: 'report_bug',
                step: 'waiting_report'
            };
        } catch (error) {
            logger.error('Error in report_bug action:', error);
            await ctx.reply('An error occurred. Please try again.');
        }
    });
    
    // Claim trial
    bot.action('claim_trial', async (ctx) => {
        try {
            const userId = ctx.from.id;
            
            // Check if already subscribed
            if (subscriptions.isActive(userId)) {
                await ctx.answerCbQuery('You already have an active subscription!');
                return;
            }
            
            // Check if can claim trial
            if (!subscriptions.canClaimTrial(userId)) {
                await ctx.answerCbQuery('You can only claim a trial once every 30 days!');
                return;
            }
            
            // Claim trial
            const success = subscriptions.claimTrial(userId);
            
            if (success) {
                await ctx.deleteMessage();
                
                const botSettings = settings.get();
                const trialHours = botSettings.trialHours || config.defaultTrialHours;
                
                const trialMsg = `
🎁 <b>TRIAL SUBSCRIPTION ACTIVATED</b>
━━━━━━━━━━━━━━━━━━━━━━

Congratulations! Your free trial has been activated successfully.

<b>⏱️ Duration:</b> ${trialHours} hours
<b>🗓️ Starts:</b> Now
<b>📅 Expires:</b> ${new Date(Date.now() + trialHours * 60 * 60 * 1000).toLocaleString()}

During your trial period, you will have access to the following features:
• UserBot Control
• Message Distribution
• Basic Statistics

To get started, click on "Control UserBot" from the main menu.

Enjoy your trial experience with Jaseb Bot!
`;
                
                await ctx.reply(trialMsg, {
                    parse_mode: 'HTML',
                    reply_markup: keyboard.mainKeyboard(userId)
                });
                
                // Notify testimonial channel if configured
                const testimonialChannel = botSettings.testimonialChannel;
                if (botSettings.autoNotification && testimonialChannel) {
                    try {
                        const user = users.get(userId);
                        
                        await bot.telegram.sendMessage(
                            testimonialChannel,
                            `🎁 <b>NEW TRIAL USER</b>\n\n` +
                            `User <a href="tg://user?id=${userId}">${user.firstName || 'User'}</a> has started a ${trialHours}-hour free trial!\n\n` +
                            `✅ Another user exploring our powerful promotion tools.`,
                            { parse_mode: 'HTML' }
                        );
                    } catch (error) {
                        logger.warn('Failed to send trial notification to testimonial channel:', error);
                    }
                }
            } else {
                await ctx.answerCbQuery('Failed to activate trial. Please try again or contact admin.');
            }
        } catch (error) {
            logger.error('Error in claim_trial action:', error);
            await ctx.answerCbQuery('An error occurred. Please try again.');
        }
    });
    
    // Control UserBot
    bot.action('control_userbot', async (ctx) => {
        try {
            const userId = ctx.from.id;
            
            // Check if user has subscription
            const isOwner = userId == config.owner;
            const isSubscribed = subscriptions.isActive(userId);
            
            if (!isOwner && !isSubscribed) {
                await ctx.deleteMessage();
                
                const subscriptionMsg = `
💎 <b>SUBSCRIPTION REQUIRED</b>
━━━━━━━━━━━━━━━━━━━━━━

You need an active subscription to access the UserBot Control Panel.

<b>Benefits of subscribing:</b>
• Control your UserBot
• Send promotional messages
• Access premium features
• Get priority support

<b>How to subscribe:</b>
1. Contact our administrator
2. Choose a subscription plan
3. Complete the payment
4. Get instant access

You can also claim a free trial to test our services before subscribing.
`;
                
                await ctx.reply(subscriptionMsg, {
                    parse_mode: 'HTML',
                    reply_markup: {
                        inline_keyboard: [
                            [
                                { text: '💬 Contact Admin', url: `tg://user?id=${config.owner}` }
                            ],
                            [
                                { text: '🔙 Back to Main Menu', callback_data: 'main_menu' }
                            ]
                        ]
                    }
                });
                return;
            }
            
            await ctx.deleteMessage();
            
            // Get userbots for this user
            const userUserbots = userbots.getByUser(userId);
            
            if (userUserbots.length === 0) {
                await ctx.reply(
                    '🤖 <b>NO USERBOTS AVAILABLE</b>\n\n' +
                    'You don\'t have any UserBots added to your account yet.\n\n' +
                    'Please contact the administrator to add a UserBot to your account.',
                    {
                        parse_mode: 'HTML',
                        reply_markup: {
                            inline_keyboard: [
                                [
                                    { text: '💬 Contact Admin', url: `tg://user?id=${config.owner}` }
                                ],
                                [
                                    { text: '🔙 Back to Main Menu', callback_data: 'main_menu' }
                                ]
                            ]
                        }
                    }
                );
                return;
            }
            
            // Initialize all userbots
            for (const bot of userUserbots) {
                try {
                    await userbot.initUserbot(bot.id);
                } catch (error) {
                    logger.error(`Failed to initialize userbot ${bot.id}:`, error);
                }
            }
            
            const controlMsg = `
🤖 <b>USERBOT CONTROL PANEL</b>
━━━━━━━━━━━━━━━━━━━━━━

Welcome to your UserBot Control Panel! Here you can manage your promotion campaigns.

<b>Available UserBots:</b> ${userUserbots.length}
${userUserbots.map((bot, i) => `${i+1}. ${bot.username || bot.phoneNumber || 'UserBot'} (${bot.isActive ? '✅ Active' : '❌ Inactive'})`).join('\n')}

<b>What you can do:</b>
• Start/Stop promotion campaigns
• Configure message content
• Set distribution delay
• Join groups automatically
• View statistics

Select an option below to manage your UserBot:
`;
            
            await ctx.reply(controlMsg, {
                parse_mode: 'HTML',
                reply_markup: keyboard.userControlKeyboard(userUserbots)
            });
        } catch (error) {
            logger.error('Error in control_userbot action:', error);
            await ctx.reply('An error occurred. Please try again.');
        }
    });
    
    // Select UserBot (for users with multiple bots)
    bot.action('select_userbot', async (ctx) => {
        try {
            await ctx.deleteMessage();
            
            const userId = ctx.from.id;
            const userUserbots = userbots.getByUser(userId);
            
            if (userUserbots.length === 0) {
                await ctx.reply(
                    '❌ No UserBots available for your account.',
                    {
                        reply_markup: keyboard.backButton('control_userbot')
                    }
                );
                return;
            }
            
            const selectMsg = `
📱 <b>SELECT USERBOT</b>
━━━━━━━━━━━━━━━━━━━━━━

You have multiple UserBots available. Please select one to control:
`;
            
            const keyboard = {
                inline_keyboard: []
            };
            
            // Create a row for each userbot
            userUserbots.forEach(bot => {
                keyboard.inline_keyboard.push([
                    {
                        text: `${bot.username || bot.phoneNumber || 'UserBot'} ${bot.isActive ? '✅' : ''}`,
                        callback_data: `select_userbot_${bot.id}`
                    }
                ]);
            });
            
            // Add back button
            keyboard.inline_keyboard.push([
                { text: '🔙 Back', callback_data: 'control_userbot' }
            ]);
            
            await ctx.reply(selectMsg, {
                parse_mode: 'HTML',
                reply_markup: keyboard
            });
        } catch (error) {
            logger.error('Error in select_userbot action:', error);
            await ctx.reply('An error occurred. Please try again.');
        }
    });
    
    // UserBot selection handler
    bot.action(/^select_userbot_(.+)$/, async (ctx) => {
        try {
            const userbotId = ctx.match[1];
            const userId = ctx.from.id;
            
            // Check if this userbot belongs to the user
            const bot = userbots.get(userbotId);
            
            if (!bot || bot.ownerId != userId) {
                await ctx.answerCbQuery('This UserBot does not belong to your account.');
                return;
            }
            
            await ctx.deleteMessage();
            
            // Initialize userbot if needed
            try {
                await userbot.initUserbot(userbotId);
            } catch (error) {
                logger.error(`Failed to initialize userbot ${userbotId}:`, error);
                await ctx.reply(
                    '❌ Failed to initialize UserBot. Please try again or contact admin.',
                    {
                        reply_markup: keyboard.backButton('control_userbot')
                    }
                );
                return;
            }
            
            const controlMsg = `
🤖 <b>USERBOT: ${bot.username || bot.phoneNumber || 'UserBot'}</b>
━━━━━━━━━━━━━━━━━━━━━━

<b>Status:</b> ${bot.isActive ? '✅ Active' : '❌ Inactive'}
<b>Groups:</b> ${bot.groups?.length || 0}
<b>Last Activity:</b> ${bot.lastActive ? new Date(bot.lastActive).toLocaleString() : 'Never'}

Select an action to perform:
`;
            
            await ctx.reply(controlMsg, {
                parse_mode: 'HTML',
                reply_markup: {
                    inline_keyboard: [
                        [
                            { 
                                text: `${bot.isActive ? '⏹️ Stop' : '▶️ Start'} Jaseb Process`,
                                callback_data: `toggle_jaseb_${userbotId}` 
                            }
                        ],
                        [
                            { text: '✏️ Set Text/Image', callback_data: `set_message_${userbotId}` },
                            { text: '⏱️ Set Delay', callback_data: `set_delay_${userbotId}` }
                        ],
                        [
                            { text: '📥 Auto Join Groups', callback_data: `auto_join_${userbotId}` },
                            { text: '📊 Jaseb Statistics', callback_data: `jaseb_stats_${userbotId}` }
                        ],
                        [
                            { text: '🔄 Set Send Mode', callback_data: `set_send_mode_${userbotId}` }
                        ],
                        [
                            { text: '🔙 Back to UserBot Selection', callback_data: 'select_userbot' }
                        ]
                    ]
                }
            });
        } catch (error) {
            logger.error('Error in select_userbot_id action:', error);
            await ctx.reply('An error occurred. Please try again.');
        }
    });
    
    // Toggle Jaseb process
    bot.action(/^toggle_jaseb_(.+)$/, async (ctx) => {
        try {
            const userbotId = ctx.match[1];
            const userId = ctx.from.id;
            
            // Check if this userbot belongs to the user
            const bot = userbots.get(userbotId);
            
            if (!bot || bot.ownerId != userId) {
                await ctx.answerCbQuery('This UserBot does not belong to your account.');
                return;
            }
            
            // Check if active
            if (bot.isActive) {
                // Stop the process
                const result = await userbot.stopJasebProcess(userbotId, ctx.telegram);
                
                if (result.success) {
                    await ctx.answerCbQuery('Jaseb process stopped successfully.');
                } else {
                    await ctx.answerCbQuery(`Failed to stop: ${result.message}`);
                }
            } else {
                // Start the process
                const result = await userbot.startJasebProcess(userbotId, ctx.telegram);
                
                if (result.success) {
                    await ctx.answerCbQuery('Jaseb process started successfully.');
                } else {
                    await ctx.answerCbQuery(`Failed to start: ${result.message}`);
                }
            }
            
            // Update button
            await ctx.editMessageReplyMarkup({
                inline_keyboard: ctx.update.callback_query.message.reply_markup.inline_keyboard.map(row => {
                    return row.map(button => {
                        if (button.callback_data === `toggle_jaseb_${userbotId}`) {
                            return {
                                ...button,
                                text: `${!bot.isActive ? '⏹️ Stop' : '▶️ Start'} Jaseb Process`
                            };
                        }
                        return button;
                    });
                })
            });
        } catch (error) {
            logger.error('Error in toggle_jaseb action:', error);
            await ctx.answerCbQuery('An error occurred. Please try again.');
        }
    });
    
    // Set message
    bot.action(/^set_message_(.+)$/, async (ctx) => {
        try {
            const userbotId = ctx.match[1];
            const userId = ctx.from.id;
            
            // Check if this userbot belongs to the user
            const bot = userbots.get(userbotId);
            
            if (!bot || bot.ownerId != userId) {
                await ctx.answerCbQuery('This UserBot does not belong to your account.');
                return;
            }
            
            await ctx.deleteMessage();
            
            const messageMsg = `
✏️ <b>SET MESSAGE CONTENT</b>
━━━━━━━━━━━━━━━━━━━━━━

Please select the type of content you want to distribute:

<b>📝 Text:</b> Send text messages with optional formatting
<b>🖼️ Photo:</b> Send images with optional captions
<b>🎥 Video:</b> Send videos with optional captions
<b>📁 File:</b> Send documents with optional captions

Choose an option:
`;
            
            await ctx.reply(messageMsg, {
                parse_mode: 'HTML',
                reply_markup: {
                    inline_keyboard: [
                        [
                            { text: '📝 Text', callback_data: `set_message_text_${userbotId}` },
                            { text: '🖼️ Photo', callback_data: `set_message_photo_${userbotId}` }
                        ],
                        [
                            { text: '🎥 Video', callback_data: `set_message_video_${userbotId}` },
                            { text: '📁 File', callback_data: `set_message_file_${userbotId}` }
                        ],
                        [
                            { text: '🔙 Back', callback_data: `select_userbot_${userbotId}` }
                        ]
                    ]
                }
            });
        } catch (error) {
            logger.error('Error in set_message action:', error);
            await ctx.reply('An error occurred. Please try again.');
        }
    });
    
    // Message type handlers
    bot.action(/^set_message_(text|photo|video|file)_(.+)$/, async (ctx) => {
        try {
            const messageType = ctx.match[1];
            const userbotId = ctx.match[2];
            const userId = ctx.from.id;
            
            // Check if this userbot belongs to the user
            const bot = userbots.get(userbotId);
            
            if (!bot || bot.ownerId != userId) {
                await ctx.answerCbQuery('This UserBot does not belong to your account.');
                return;
            }
            
            await ctx.deleteMessage();
            
            let promptMsg = '';
            
            switch (messageType) {
                case 'text':
                    promptMsg = `
📝 <b>SET TEXT MESSAGE</b>
━━━━━━━━━━━━━━━━━━━━━━

Please send the text message you want to distribute.

<b>Formatting:</b>
• You can use basic formatting like <b>bold</b>, <i>italic</i>, etc.
• You can include links and mentions
• Emojis are supported${bot.premium.premiumEmojis ? ', including premium emojis' : ''}

Type your message now or /cancel to go back.
`;
                    break;
                    
                case 'photo':
                    promptMsg = `
🖼️ <b>SET PHOTO MESSAGE</b>
━━━━━━━━━━━━━━━━━━━━━━

Please send the photo you want to distribute.

<b>Notes:</b>
• You can add a caption to the photo
• The caption can include formatting
• For best results, use images optimized for Telegram

Send your photo now or /cancel to go back.
`;
                    break;
                    
                case 'video':
                    promptMsg = `
🎥 <b>SET VIDEO MESSAGE</b>
━━━━━━━━━━━━━━━━━━━━━━

Please send the video you want to distribute.

<b>Notes:</b>
• You can add a caption to the video
• The caption can include formatting
• For best results, keep videos under 10MB

Send your video now or /cancel to go back.
`;
                    break;
                    
                case 'file':
                    promptMsg = `
📁 <b>SET FILE MESSAGE</b>
━━━━━━━━━━━━━━━━━━━━━━

Please send the file you want to distribute.

<b>Notes:</b>
• You can add a caption to the file
• The caption can include formatting
• For best results, keep files under 10MB

Send your file now or /cancel to go back.
`;
                    break;
            }
            
            await ctx.reply(promptMsg, {
                parse_mode: 'HTML',
                reply_markup: keyboard.backButton(`set_message_${userbotId}`)
            });
            
            // Set conversation state
            bot.context.userStates = bot.context.userStates || {};
            bot.context.userStates[ctx.from.id] = {
                action: 'set_message',
                messageType: messageType,
                userbotId: userbotId,
                step: 'waiting_content'
            };
        } catch (error) {
            logger.error('Error in set_message_type action:', error);
            await ctx.reply('An error occurred. Please try again.');
        }
    });
    
    // Set delay
    bot.action(/^set_delay_(.+)$/, async (ctx) => {
        try {
            const userbotId = ctx.match[1];
            const userId = ctx.from.id;
            
            // Check if this userbot belongs to the user
            const bot = userbots.get(userbotId);
            
            if (!bot || bot.ownerId != userId) {
                await ctx.answerCbQuery('This UserBot does not belong to your account.');
                return;
            }
            
            await ctx.deleteMessage();
            
            const currentDelay = bot.settings?.delay || config.defaultDelay;
            
            const delayMsg = `
⏱️ <b>SET DISTRIBUTION DELAY</b>
━━━━━━━━━━━━━━━━━━━━━━

Set how long to wait between sending messages to different groups.

<b>Current delay:</b> ${currentDelay} seconds

<b>Recommended settings:</b>
• 30-60 seconds for normal use
• 60-120 seconds for safer distribution
• 10-30 seconds for faster distribution (higher risk)

Please send your desired delay in seconds or /cancel to go back.
`;
            
            await ctx.reply(delayMsg, {
                parse_mode: 'HTML',
                reply_markup: keyboard.backButton(`select_userbot_${userbotId}`)
            });
            
            // Set conversation state
            bot.context.userStates = bot.context.userStates || {};
            bot.context.userStates[ctx.from.id] = {
                action: 'set_delay',
                userbotId: userbotId,
                step: 'waiting_delay'
            };
        } catch (error) {
            logger.error('Error in set_delay action:', error);
            await ctx.reply('An error occurred. Please try again.');
        }
    });
    
    // Auto join groups
    bot.action(/^auto_join_(.+)$/, async (ctx) => {
        try {
            const userbotId = ctx.match[1];
            const userId = ctx.from.id;
            
            // Check if this userbot belongs to the user
            const bot = userbots.get(userbotId);
            
            if (!bot || bot.ownerId != userId) {
                await ctx.answerCbQuery('This UserBot does not belong to your account.');
                return;
            }
            
            await ctx.deleteMessage();
            
            const autoJoinMsg = `
📥 <b>AUTO JOIN GROUPS</b>
━━━━━━━━━━━━━━━━━━━━━━

Automatically join groups from invitation links in a target channel.

<b>How it works:</b>
1. Send the ID of a channel/group containing invitation links
2. The UserBot will scan for links and join the groups
3. Groups will be added to your distribution list

Please send the channel/group ID (e.g. -100123456789) or /cancel to go back.
`;
            
            await ctx.reply(autoJoinMsg, {
                parse_mode: 'HTML',
                reply_markup: keyboard.backButton(`select_userbot_${userbotId}`)
            });
            
            // Set conversation state
            bot.context.userStates = bot.context.userStates || {};
            bot.context.userStates[ctx.from.id] = {
                action: 'auto_join',
                userbotId: userbotId,
                step: 'waiting_channel_id'
            };
        } catch (error) {
            logger.error('Error in auto_join action:', error);
            await ctx.reply('An error occurred. Please try again.');
        }
    });
    
    // Jaseb statistics
    bot.action(/^jaseb_stats_(.+)$/, async (ctx) => {
        try {
            const userbotId = ctx.match[1];
            const userId = ctx.from.id;
            
            // Check if this userbot belongs to the user
            const bot = userbots.get(userbotId);
            
            if (!bot || bot.ownerId != userId) {
                await ctx.answerCbQuery('This UserBot does not belong to your account.');
                return;
            }
            
            await ctx.deleteMessage();
            
            // Get statistics
            const groupsCount = bot.groups?.length || 0;
            
            const statsMsg = `
📊 <b>JASEB STATISTICS</b>
━━━━━━━━━━━━━━━━━━━━━━

<b>UserBot:</b> ${bot.username || bot.phoneNumber || 'Unknown'}
<b>Status:</b> ${bot.isActive ? '✅ Active' : '❌ Inactive'}
<b>Last Activity:</b> ${bot.lastActive ? new Date(bot.lastActive).toLocaleString() : 'Never'}

<b>Groups:</b> ${groupsCount}
<b>Distribution Mode:</b> ${bot.settings?.mode === 'forward' ? 'Forward' : 'Copy/Paste'}
<b>Distribution Type:</b> ${bot.settings?.sendType === 'instant' ? 'Instant' : 'Per Group'}
<b>Delay:</b> ${bot.settings?.delay || config.defaultDelay} seconds

<b>Premium Features:</b>
• Premium Emojis: ${bot.premium?.premiumEmojis ? '✅ Enabled' : '❌ Disabled'}
• Auto Update: ${bot.premium?.autoUpdate ? '✅ Enabled' : '❌ Disabled'}
• Auto Skip: ${bot.premium?.autoSkip ? '✅ Enabled' : '❌ Disabled'}
• Template Format: ${bot.premium?.templateFormat ? '✅ Enabled' : '❌ Disabled'}
`;
            
            await ctx.reply(statsMsg, {
                parse_mode: 'HTML',
                reply_markup: keyboard.backButton(`select_userbot_${userbotId}`)
            });
        } catch (error) {
            logger.error('Error in jaseb_stats action:', error);
            await ctx.reply('An error occurred. Please try again.');
        }
    });
    
    // Set send mode
    bot.action(/^set_send_mode_(.+)$/, async (ctx) => {
        try {
            const userbotId = ctx.match[1];
            const userId = ctx.from.id;
            
            // Check if this userbot belongs to the user
            const bot = userbots.get(userbotId);
            
            if (!bot || bot.ownerId != userId) {
                await ctx.answerCbQuery('This UserBot does not belong to your account.');
                return;
            }
            
            await ctx.deleteMessage();
            
            const currentMode = bot.settings?.mode || 'copypaste';
            const currentSendType = bot.settings?.sendType || 'pergroup';
            
            const modeMsg = `
🔄 <b>SET SEND MODE</b>
━━━━━━━━━━━━━━━━━━━━━━

Configure how messages are sent to groups.

<b>Send Mode:</b>
• <b>Forward:</b> Forward messages from a source
• <b>Copy/Paste:</b> Send as new messages directly

<b>Distribution Type:</b>
• <b>Instant:</b> Send to multiple groups simultaneously
• <b>Per Group:</b> Send one by one with controlled delays

Current settings:
• Mode: ${currentMode === 'forward' ? 'Forward' : 'Copy/Paste'}
• Type: ${currentSendType === 'instant' ? 'Instant' : 'Per Group'}

Select your preferred settings:
`;
            
            await ctx.reply(modeMsg, {
                parse_mode: 'HTML',
                reply_markup: keyboard.sendModeKeyboard(userbotId, currentMode, currentSendType)
            });
        } catch (error) {
            logger.error('Error in set_send_mode action:', error);
            await ctx.reply('An error occurred. Please try again.');
        }
    });
    
    // Set mode handler
    bot.action(/^set_mode_(.+)_(forward|copypaste)$/, async (ctx) => {
        try {
            const userbotId = ctx.match[1];
            const mode = ctx.match[2];
            const userId = ctx.from.id;
            
            // Check if this userbot belongs to the user
            const bot = userbots.get(userbotId);
            
            if (!bot || bot.ownerId != userId) {
                await ctx.answerCbQuery('This UserBot does not belong to your account.');
                return;
            }
            
            // Update settings
            if (!bot.settings) {
                bot.settings = {
                    delay: config.defaultDelay,
                    mode: mode,
                    sendType: 'pergroup'
                };
            } else {
                bot.settings.mode = mode;
            }
            
            userbots.update(userbotId, { settings: bot.settings });
            
            await ctx.answerCbQuery(`Send mode set to ${mode === 'forward' ? 'Forward' : 'Copy/Paste'}`);
            
            // Update keyboard
            await ctx.editMessageReplyMarkup(
                keyboard.sendModeKeyboard(userbotId, mode, bot.settings.sendType).inline_keyboard
            );
        } catch (error) {
            logger.error('Error in set_mode action:', error);
            await ctx.answerCbQuery('An error occurred. Please try again.');
        }
    });
    
    // Set send type handler
    bot.action(/^set_send_type_(.+)_(instant|pergroup)$/, async (ctx) => {
        try {
            const userbotId = ctx.match[1];
            const sendType = ctx.match[2];
            const userId = ctx.from.id;
            
            // Check if this userbot belongs to the user
            const bot = userbots.get(userbotId);
            
            if (!bot || bot.ownerId != userId) {
                await ctx.answerCbQuery('This UserBot does not belong to your account.');
                return;
            }
            
            // Update settings
            if (!bot.settings) {
                bot.settings = {
                    delay: config.defaultDelay,
                    mode: 'copypaste',
                    sendType: sendType
                };
            } else {
                bot.settings.sendType = sendType;
            }
            
            userbots.update(userbotId, { settings: bot.settings });
            
            await ctx.answerCbQuery(`Distribution type set to ${sendType === 'instant' ? 'Instant' : 'Per Group'}`);
            
            // Update keyboard
            await ctx.editMessageReplyMarkup(
                keyboard.sendModeKeyboard(userbotId, bot.settings.mode, sendType).inline_keyboard
            );
        } catch (error) {
            logger.error('Error in set_send_type action:', error);
            await ctx.answerCbQuery('An error occurred. Please try again.');
        }
    });
    
    // How to use guide
    bot.action('how_to_use', async (ctx) => {
        try {
            await ctx.deleteMessage();
            
            const guideMsg = `
📖 <b>HOW TO USE JASEB BOT</b>
━━━━━━━━━━━━━━━━━━━━━━

<b>Step 1: Set up your UserBot</b>
• Contact the admin to add a UserBot to your account
• Ensure your subscription is active

<b>Step 2: Configure Message Content</b>
• Click on "Set Text/Image"
• Choose the content type (text, photo, video, file)
• Send your promotional content

<b>Step 3: Configure Distribution Settings</b>
• Set the delay between messages (recommended: 30-60 seconds)
• Choose your send mode (Copy/Paste or Forward)
• Select distribution type (Per Group or Instant)

<b>Step 4: Start the Process</b>
• Click "Start Jaseb Process"
• Monitor the progress in real-time
• Check statistics to evaluate performance

<b>Additional Features:</b>
• Auto Join Groups: Automatically join groups from invitation links
• Statistics: View detailed performance metrics
• Premium Features: Contact admin to enable premium features

<b>Best Practices:</b>
• Use appropriate delays to avoid spam detection
• Create engaging content that converts
• Regularly update your group list
• Monitor success rates and adjust strategy

Need more help? Contact our admin:
`;
            
            await ctx.reply(guideMsg, {
                parse_mode: 'HTML',
                reply_markup: {
                    inline_keyboard: [
                        [
                            { text: '💬 Contact Admin', url: `tg://user?id=${config.owner}` }
                        ],
                        [
                            { text: '🔙 Back', callback_data: 'control_userbot' }
                        ]
                    ]
                }
            });
        } catch (error) {
            logger.error('Error in how_to_use action:', error);
            await ctx.reply('An error occurred. Please try again.');
        }
    });
    
    // Handle text messages for various states
    bot.on('text', async (ctx) => {
        // Skip owner messages, handled in ownerHandler.js
        if (ctx.from.id == config.owner) {
            return;
        }
        
        // Check for cancel command
        if (ctx.message.text === '/cancel') {
            bot.context.userStates = bot.context.userStates || {};
            const prevState = bot.context.userStates[ctx.from.id];
            
            if (prevState) {
                delete bot.context.userStates[ctx.from.id];
                
                // Determine where to go back to
                let backCallback = 'main_menu';
                
                if (prevState.action === 'set_message') {
                    backCallback = `set_message_${prevState.userbotId}`;
                } else if (prevState.action === 'set_delay' || prevState.action === 'auto_join') {
                    backCallback = `select_userbot_${prevState.userbotId}`;
                }
                
                await ctx.reply('Operation canceled.', {
                    reply_markup: keyboard.backButton(backCallback)
                });
            } else {
                await ctx.reply('No active operation to cancel. Use /start to access the main menu.');
            }
            
            return;
        }
        
        // Check for user states
        bot.context.userStates = bot.context.userStates || {};
        const state = bot.context.userStates[ctx.from.id];
        
        if (!state) return;
        
        try {
            switch (state.action) {
                case 'report_bug':
                    if (state.step === 'waiting_report') {
                        const report = ctx.message.text;
                        
                        // Save report
                        const user = users.get(ctx.from.id);
                        const reportData = {
                            userId: ctx.from.id,
                            username: user?.username || ctx.from.username,
                            name: `${user?.firstName || ctx.from.first_name} ${user?.lastName || ctx.from.last_name || ''}`.trim(),
                            report: report,
                            timestamp: new Date().toISOString()
                        };
                        
                        // Log to report channel if configured
                        const botSettings = settings.get();
                        if (botSettings.reportChannel) {
                            try {
                                await ctx.telegram.sendMessage(
                                    botSettings.reportChannel,
                                    `🐞 <b>BUG REPORT</b>\n\n` +
                                    `<b>User:</b> <a href="tg://user?id=${reportData.userId}">${reportData.name}</a>\n` +
                                    `<b>ID:</b> <code>${reportData.userId}</code>\n` +
                                    `<b>Username:</b> ${reportData.username ? '@' + reportData.username : 'None'}\n` +
                                    `<b>Time:</b> ${new Date().toLocaleString()}\n\n` +
                                    `<b>Report:</b>\n${reportData.report}`,
                                    { 
                                        parse_mode: 'HTML',
                                        reply_markup: {
                                            inline_keyboard: [
                                                [
                                                    { text: '🎁 Give Trial', callback_data: `give_trial_${reportData.userId}` }
                                                ]
                                            ]
                                        }
                                    }
                                );
                            } catch (error) {
                                logger.warn('Failed to send bug report to channel:', error);
                            }
                        }
                        
                        await ctx.reply(
                            '✅ <b>Report Submitted</b>\n\n' +
                            'Thank you for your report! We will investigate the issue and take appropriate action.\n\n' +
                            'If we need more information, we will contact you directly.',
                            {
                                parse_mode: 'HTML',
                                reply_markup: keyboard.backButton('main_menu')
                            }
                        );
                        
                        // Clear state
                        delete bot.context.userStates[ctx.from.id];
                    }
                    break;
                    
                case 'set_message':
                    if (state.step === 'waiting_content' && state.messageType === 'text') {
                        const text = ctx.message.text;
                        
                        // Set message for userbot
                        await userbot.setMessage(state.userbotId, {
                            type: 'text',
                            content: text
                        });
                        
                        await ctx.reply(
                            '✅ <b>Text Message Set</b>\n\n' +
                            'Your text message has been set successfully. It will be used for distribution when you start the Jaseb process.\n\n' +
                            '<b>Preview:</b>\n' +
                            text,
                            {
                                parse_mode: 'HTML',
                                reply_markup: keyboard.backButton(`select_userbot_${state.userbotId}`)
                            }
                        );
                        
                        // Clear state
                        delete bot.context.userStates[ctx.from.id];
                    }
                    break;
                    
                case 'set_delay':
                    if (state.step === 'waiting_delay') {
                        const delay = parseInt(ctx.message.text);
                        
                        if (isNaN(delay) || delay <= 0) {
                            await ctx.reply(
                                '❌ <b>Invalid Delay</b>\n\n' +
                                'Please enter a positive number for the delay in seconds.',
                                {
                                    parse_mode: 'HTML'
                                }
                            );
                            return;
                        }
                        
                        // Get userbot
                        const bot = userbots.get(state.userbotId);
                        
                        // Update settings
                        if (!bot.settings) {
                            bot.settings = {
                                delay: delay,
                                mode: 'copypaste',
                                sendType: 'pergroup'
                            };
                        } else {
                            bot.settings.delay = delay;
                        }
                        
                        userbots.update(state.userbotId, { settings: bot.settings });
                        
                        await ctx.reply(
                            '✅ <b>Delay Set</b>\n\n' +
                            `The distribution delay has been set to ${delay} seconds.`,
                            {
                                parse_mode: 'HTML',
                                reply_markup: keyboard.backButton(`select_userbot_${state.userbotId}`)
                            }
                        );
                        
                        // Clear state
                        delete bot.context.userStates[ctx.from.id];
                    }
                    break;
                    
                case 'auto_join':
                    if (state.step === 'waiting_channel_id') {
                        const channelId = ctx.message.text;
                        
                        await ctx.reply(
                            '🔄 <b>Auto Join Process Started</b>\n\n' +
                            'The UserBot is now scanning the channel for group links. This may take some time.\n\n' +
                            'You will be notified when the process is complete.',
                            {
                                parse_mode: 'HTML'
                            }
                        );
                        
                        try {
                            // Initialize userbot if needed
                            await userbot.initUserbot(state.userbotId);
                            
                            // Start auto join process
                            const joinedGroups = await userbot.autoJoinGroups(state.userbotId, channelId);
                            
                            await ctx.reply(
                                '✅ <b>Auto Join Complete</b>\n\n' +
                                `Successfully joined ${joinedGroups.length} groups.\n\n` +
                                'These groups have been added to your distribution list.',
                                {
                                    parse_mode: 'HTML',
                                    reply_markup: keyboard.backButton(`select_userbot_${state.userbotId}`)
                                }
                            );
                        } catch (error) {
                            logger.error('Error in auto join process:', error);
                            
                            await ctx.reply(
                                '❌ <b>Error</b>\n\n' +
                                'Failed to complete the auto join process. Please check that:\n' +
                                '• The channel ID is correct\n' +
                                '• The UserBot is a member of the channel\n' +
                                '• The channel contains valid group links\n\n' +
                                'Error details: ' + error.message,
                                {
                                    parse_mode: 'HTML',
                                    reply_markup: keyboard.backButton(`select_userbot_${state.userbotId}`)
                                }
                            );
                        }
                        
                        // Clear state
                        delete bot.context.userStates[ctx.from.id];
                    }
                    break;
            }
        } catch (error) {
            logger.error('Error processing user text message:', error);
            await ctx.reply('An error occurred. Please try again.');
            delete bot.context.userStates[ctx.from.id];
        }
    });
    
    // Handle photo uploads for message setting
    bot.on('photo', async (ctx) => {
        // Check for user states
        bot.context.userStates = bot.context.userStates || {};
        const state = bot.context.userStates[ctx.from.id];
        
        if (!state || state.action !== 'set_message' || state.messageType !== 'photo' || state.step !== 'waiting_content') {
            return;
        }
        
        try {
            const photo = ctx.message.photo[ctx.message.photo.length - 1]; // Get highest resolution
            const fileId = photo.file_id;
            const caption = ctx.message.caption || '';
            
            // Set message for userbot
            await userbot.setMessage(state.userbotId, {
                type: 'photo',
                content: fileId,
                caption: caption
            });
            
            await ctx.reply(
                '✅ <b>Photo Message Set</b>\n\n' +
                'Your photo message has been set successfully. It will be used for distribution when you start the Jaseb process.\n\n' +
                (caption ? `<b>Caption:</b>\n${caption}` : '<i>No caption provided</i>'),
                {
                    parse_mode: 'HTML',
                    reply_markup: keyboard.backButton(`select_userbot_${state.userbotId}`)
                }
            );
            
            // Clear state
            delete bot.context.userStates[ctx.from.id];
        } catch (error) {
            logger.error('Error processing photo upload:', error);
            await ctx.reply('An error occurred. Please try again.');
            delete bot.context.userStates[ctx.from.id];
        }
    });
    
    // Handle video uploads for message setting
    bot.on('video', async (ctx) => {
        // Check for user states
        bot.context.userStates = bot.context.userStates || {};
        const state = bot.context.userStates[ctx.from.id];
        
        if (!state || state.action !== 'set_message' || state.messageType !== 'video' || state.step !== 'waiting_content') {
            return;
        }
        
        try {
            const fileId = ctx.message.video.file_id;
            const caption = ctx.message.caption || '';
            
            // Set message for userbot
            await userbot.setMessage(state.userbotId, {
                type: 'video',
                content: fileId,
                caption: caption
            });
            
            await ctx.reply(
                '✅ <b>Video Message Set</b>\n\n' +
                'Your video message has been set successfully. It will be used for distribution when you start the Jaseb process.\n\n' +
                (caption ? `<b>Caption:</b>\n${caption}` : '<i>No caption provided</i>'),
                {
                    parse_mode: 'HTML',
                    reply_markup: keyboard.backButton(`select_userbot_${state.userbotId}`)
                }
            );
            
            // Clear state
            delete bot.context.userStates[ctx.from.id];
        } catch (error) {
            logger.error('Error processing video upload:', error);
            await ctx.reply('An error occurred. Please try again.');
            delete bot.context.userStates[ctx.from.id];
        }
    });
    
    // Handle document uploads for message setting
    bot.on('document', async (ctx) => {
        // Check for user states
        bot.context.userStates = bot.context.userStates || {};
        const state = bot.context.userStates[ctx.from.id];
        
        if (!state || state.action !== 'set_message' || state.messageType !== 'file' || state.step !== 'waiting_content') {
            return;
        }
        
        try {
            const fileId = ctx.message.document.file_id;
            const fileName = ctx.message.document.file_name || 'document';
            const caption = ctx.message.caption || '';
            
            // Set message for userbot
            await userbot.setMessage(state.userbotId, {
                type: 'document',
                content: fileId,
                caption: caption,
                fileName: fileName
            });
            
            await ctx.reply(
                '✅ <b>File Message Set</b>\n\n' +
                'Your file message has been set successfully. It will be used for distribution when you start the Jaseb process.\n\n' +
                `<b>File:</b> ${fileName}\n` +
                (caption ? `<b>Caption:</b>\n${caption}` : '<i>No caption provided</i>'),
                {
                    parse_mode: 'HTML',
                    reply_markup: keyboard.backButton(`select_userbot_${state.userbotId}`)
                }
            );
            
            // Clear state
            delete bot.context.userStates[ctx.from.id];
        } catch (error) {
            logger.error('Error processing document upload:', error);
            await ctx.reply('An error occurred. Please try again.');
            delete bot.context.userStates[ctx.from.id];
        }
    });
};

module.exports = setupUserHandlers;
