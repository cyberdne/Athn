const fs = require('fs');
const path = require('path');
const { Telegram } = require('telegraf');
const ExcelJS = require('exceljs');
const config = require('../config');
const { users, userbots, settings, subscriptions } = require('../database');
const logger = require('./logger');

// Create reports directory if it doesn't exist
const reportsDir = path.join(config.dataDir, 'reports');
if (!fs.existsSync(reportsDir)) {
    fs.mkdirSync(reportsDir, { recursive: true });
}

// Initialize Telegram client
const telegram = new Telegram(config.token);

// Generate daily/weekly report
const generateReport = async (isDaily = true) => {
    try {
        const botSettings = settings.get();
        const allUsers = users.getAll();
        const allUserbots = userbots.getAll();
        const allSubscriptions = subscriptions.getAll();
        
        // Get statistics
        const totalUsers = allUsers.length;
        const activeUsers = allUsers.filter(user => {
            const lastActivity = new Date(user.lastActivity);
            const daysDiff = (new Date() - lastActivity) / (1000 * 60 * 60 * 24);
            return daysDiff <= (isDaily ? 1 : 7);
        }).length;
        
        const totalUserbots = allUserbots.length;
        const activeUserbots = allUserbots.filter(bot => bot.isActive).length;
        
        const paidSubscriptions = allSubscriptions.filter(sub => !sub.isTrial && subscriptions.isActive(sub.userId)).length;
        const trialSubscriptions = allSubscriptions.filter(sub => sub.isTrial && subscriptions.isActive(sub.userId)).length;
        
        // Calculate uptime
        const processUptime = process.uptime();
        const days = Math.floor(processUptime / (24 * 60 * 60));
        const hours = Math.floor((processUptime % (24 * 60 * 60)) / (60 * 60));
        const minutes = Math.floor((processUptime % (60 * 60)) / 60);
        const seconds = Math.floor(processUptime % 60);
        
        const uptimeString = `${days}d ${hours}h ${minutes}m ${seconds}s`;
        
        // Generate Excel report
        const workbook = new ExcelJS.Workbook();
        workbook.creator = 'Jaseb Bot';
        workbook.created = new Date();
        
        // Users sheet
        const usersSheet = workbook.addWorksheet('Users');
        usersSheet.columns = [
            { header: 'ID', key: 'id', width: 20 },
            { header: 'Username', key: 'username', width: 20 },
            { header: 'First Name', key: 'firstName', width: 20 },
            { header: 'Last Name', key: 'lastName', width: 20 },
            { header: 'Registration Date', key: 'registeredAt', width: 25 },
            { header: 'Last Activity', key: 'lastActivity', width: 25 },
            { header: 'Subscription Status', key: 'subscriptionStatus', width: 20 }
        ];
        
        // Add header formatting
        usersSheet.getRow(1).font = { bold: true };
        usersSheet.getRow(1).alignment = { vertical: 'middle', horizontal: 'center' };
        
        // Add user data
        allUsers.forEach(user => {
            const sub = subscriptions.get(user.id);
            const isActive = sub && subscriptions.isActive(user.id);
            
            usersSheet.addRow({
                id: user.id,
                username: user.username || '-',
                firstName: user.firstName || '-',
                lastName: user.lastName || '-',
                registeredAt: user.registeredAt,
                lastActivity: user.lastActivity,
                subscriptionStatus: isActive ? 
                    (sub.isTrial ? 'Trial' : 'Paid') : 
                    (sub ? 'Expired' : 'None')
            });
        });
        
        // UserbotS sheet
        const userbotsSheet = workbook.addWorksheet('Userbots');
        userbotsSheet.columns = [
            { header: 'ID', key: 'id', width: 20 },
            { header: 'Owner ID', key: 'ownerId', width: 20 },
            { header: 'Username', key: 'username', width: 20 },
            { header: 'Phone Number', key: 'phoneNumber', width: 20 },
            { header: 'Added Date', key: 'addedAt', width: 25 },
            { header: 'Is Active', key: 'isActive', width: 15 },
            { header: 'Groups Count', key: 'groupsCount', width: 15 },
            { header: 'Premium Features', key: 'premium', width: 30 }
        ];
        
        // Add header formatting
        userbotsSheet.getRow(1).font = { bold: true };
        userbotsSheet.getRow(1).alignment = { vertical: 'middle', horizontal: 'center' };
        
        // Add userbot data
        allUserbots.forEach(bot => {
            const premiumFeatures = Object.entries(bot.premium)
                .filter(([_, enabled]) => enabled)
                .map(([feature]) => feature)
                .join(', ');
            
            userbotsSheet.addRow({
                id: bot.id,
                ownerId: bot.ownerId,
                username: bot.username || '-',
                phoneNumber: bot.phoneNumber || '-',
                addedAt: bot.addedAt,
                isActive: bot.isActive ? 'Yes' : 'No',
                groupsCount: bot.groups?.length || 0,
                premium: premiumFeatures || 'None'
            });
        });
        
        // Save the workbook
        const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
        const reportType = isDaily ? 'daily' : 'weekly';
        const reportFilename = `${reportType}-report-${timestamp}.xlsx`;
        const reportPath = path.join(reportsDir, reportFilename);
        
        await workbook.xlsx.writeFile(reportPath);
        
        // Send report to channel if configured
        if (botSettings.reportChannel) {
            // First send text summary
            const reportMessage = `
<b>📊 ${isDaily ? 'DAILY' : 'WEEKLY'} BOT REPORT</b> 
<i>${new Date().toISOString().split('T')[0]}</i>
━━━━━━━━━━━━━━━━━━━━━━

<b>👥 Users Statistics:</b>
 • Total Users: <b>${totalUsers}</b>
 • Active Users: <b>${activeUsers}</b> (last ${isDaily ? '24h' : '7 days'})

<b>🤖 UserBot Statistics:</b>
 • Total UserBots: <b>${totalUserbots}</b>
 • Active UserBots: <b>${activeUserbots}</b>

<b>💰 Subscription Statistics:</b>
 • Paid Subscriptions: <b>${paidSubscriptions}</b>
 • Trial Subscriptions: <b>${trialSubscriptions}</b>

<b>⚙️ System Information:</b>
 • Bot Uptime: <b>${uptimeString}</b>
 • Health Status: <b>✅ Good</b>
 • Memory Usage: <b>${Math.round(process.memoryUsage().heapUsed / 1024 / 1024)} MB</b>

<i>Detailed report attached below</i>
`;
            
            await telegram.sendMessage(botSettings.reportChannel, reportMessage, { 
                parse_mode: 'HTML' 
            });
            
            // Then send Excel file
            await telegram.sendDocument(botSettings.reportChannel, {
                source: reportPath,
                filename: reportFilename
            });
            
            logger.info(`Sent ${reportType} report to channel`);
        }
        
        return reportPath;
    } catch (error) {
        logger.error(`Error generating report:`, error);
        return null;
    }
};

// Export methods
module.exports = {
    generateDailyReport: () => generateReport(true),
    generateWeeklyReport: () => generateReport(false)
};
