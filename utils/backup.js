const fs = require('fs');
const path = require('path');
const { createGzip } = require('zlib');
const { pipeline } = require('stream');
const { promisify } = require('util');
const config = require('../config');
const logger = require('./logger');

const pipe = promisify(pipeline);

// Backup directory
const backupDir = path.join(config.dataDir, 'backups');

// Create backup directory if it doesn't exist
if (!fs.existsSync(backupDir)) {
    fs.mkdirSync(backupDir, { recursive: true });
}

// Create a backup of all database files
const createBackup = async () => {
    const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
    const backupFilename = `backup-${timestamp}.tar.gz`;
    const backupPath = path.join(backupDir, backupFilename);
    
    try {
        // Get all JSON files in the data directory
        const files = fs.readdirSync(config.dataDir)
            .filter(file => file.endsWith('.json'))
            .map(file => path.join(config.dataDir, file));
        
        if (files.length === 0) {
            logger.warn('No database files found for backup');
            return null;
        }
        
        // Create a tar archive and compress it
        const tar = require('tar');
        await tar.create(
            {
                gzip: true,
                file: backupPath,
                cwd: config.dataDir
            },
            files.map(f => path.relative(config.dataDir, f))
        );
        
        logger.info(`Backup created successfully: ${backupFilename}`);
        
        // Cleanup old backups - keep only the 5 most recent
        const backups = fs.readdirSync(backupDir)
            .filter(file => file.startsWith('backup-') && file.endsWith('.tar.gz'))
            .sort()
            .reverse();
        
        if (backups.length > 5) {
            const toDelete = backups.slice(5);
            toDelete.forEach(file => {
                fs.unlinkSync(path.join(backupDir, file));
                logger.debug(`Deleted old backup: ${file}`);
            });
        }
        
        return backupPath;
    } catch (error) {
        logger.error('Error creating backup:', error);
        return null;
    }
};

// Restore from a specific backup file
const restoreBackup = async (backupFilename) => {
    const backupPath = path.join(backupDir, backupFilename);
    
    try {
        if (!fs.existsSync(backupPath)) {
            throw new Error(`Backup file not found: ${backupFilename}`);
        }
        
        // Extract the backup
        const tar = require('tar');
        await tar.extract({
            file: backupPath,
            cwd: config.dataDir
        });
        
        logger.info(`Restored backup successfully: ${backupFilename}`);
        return true;
    } catch (error) {
        logger.error('Error restoring backup:', error);
        return false;
    }
};

// List available backups
const listBackups = () => {
    try {
        return fs.readdirSync(backupDir)
            .filter(file => file.startsWith('backup-') && file.endsWith('.tar.gz'))
            .map(file => {
                const stats = fs.statSync(path.join(backupDir, file));
                return {
                    filename: file,
                    timestamp: new Date(stats.mtime).toISOString(),
                    size: stats.size
                };
            })
            .sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));
    } catch (error) {
        logger.error('Error listing backups:', error);
        return [];
    }
};

// Restore the most recent backup
const restoreLatest = async () => {
    const backups = listBackups();
    
    if (backups.length === 0) {
        logger.warn('No backups available for restore');
        return false;
    }
    
    return await restoreBackup(backups[0].filename);
};

module.exports = {
    createBackup,
    restoreBackup,
    listBackups,
    restoreLatest
};
