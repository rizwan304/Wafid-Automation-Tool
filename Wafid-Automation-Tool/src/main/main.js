const { app, BrowserWindow, ipcMain, dialog } = require('electron');
const path = require('path');
const fs = require('fs');
const Store = require('electron-store');
const csv = require('csv-parser');
const { runAutomation } = require('../automation/wafid_bot');

const store = new Store();

let mainWindow;
let isAutomationRunning = false;

function createWindow() {
    mainWindow = new BrowserWindow({
        width: 1200,
        height: 800,
        webPreferences: {
            preload: path.join(__dirname, 'preload.js'),
            contextIsolation: true,
            nodeIntegration: false,
        },
    });

    mainWindow.loadFile(path.join(__dirname, '../renderer/index.html'));
}

app.whenReady().then(() => {
    createWindow();

    app.on('activate', () => {
        if (BrowserWindow.getAllWindows().length === 0) {
            createWindow();
        }
    });
});

app.on('window-all-closed', () => {
    if (process.platform !== 'darwin') {
        app.quit();
    }
});

// سیٹنگز حاصل کرنا اور محفوظ کرنا
ipcMain.handle('get-settings', () => store.get('settings', {}));
ipcMain.handle('save-settings', (event, settings) => {
    store.set('settings', settings);
});

// لاگ بھیجنے کا فنکشن
const logToUI = (log) => {
    if (mainWindow) {
        mainWindow.webContents.send('log-update', log);
    }
};

// آٹومیشن شروع/بند کرنا
ipcMain.on('toggle-automation', async (event, { filePath }) => {
    if (isAutomationRunning) {
        isAutomationRunning = false;
        logToUI({ status: 'INFO', message: 'Automation stopping...' });
        return;
    }

    isAutomationRunning = true;
    logToUI({ status: 'INFO', message: 'Automation started...' });
    const settings = store.get('settings', {});
    const targetCenter = settings.targetCenter;

    if (!targetCenter) {
        logToUI({ status: 'ERROR', message: 'Target Medical Center is not set in settings!' });
        isAutomationRunning = false;
        return;
    }
    
    const passportRecords = [];
    fs.createReadStream(filePath)
        .pipe(csv())
        .on('data', (data) => passportRecords.push(data))
        .on('end', async () => {
            logToUI({ status: 'INFO', message: `${passportRecords.length} records loaded from CSV.` });
            
            for (const record of passportRecords) {
                if (!isAutomationRunning) {
                    logToUI({ status: 'INFO', message: 'Automation stopped by user.' });
                    break;
                }
                
                logToUI({ status: 'INFO', message: `Processing Passport: ${record.passportNumber}` });

                // اس وقت تک کوشش کریں جب تک کہ ٹارگٹ سینٹر نہ مل جائے
                let success = false;
                while (!success && isAutomationRunning) {
                    try {
                        const result = await runAutomation(record, settings, logToUI);
                        
                        // UI پر نتیجہ بھیجنا
                        mainWindow.webContents.send('result-update', result);
                        
                        if (result.status === 'Paid') {
                            success = true; // کامیاب ہونے پر اگلے ریکارڈ پر جائیں
                        } else {
                            // ناکامی پر تھوڑا انتظار
                            const delay = Math.floor(Math.random() * (15000 - 5000 + 1) + 5000); // 5-15 سیکنڈ
                            logToUI({ status: 'RETRY', message: `Target not matched. Retrying after ${delay / 1000} seconds...` });
                            await new Promise(resolve => setTimeout(resolve, delay));
                        }
                    } catch (error) {
                        logToUI({ status: 'ERROR', message: `An error occurred: ${error.message}` });
                        break; 
                    }
                }
            }
            
            isAutomationRunning = false;
            logToUI({ status: 'COMPLETE', message: 'Automation process finished for all records.' });
            mainWindow.webContents.send('automation-finished');
        });
});

// فائل اپلوڈ ڈائیلاگ
ipcMain.handle('open-file-dialog', async () => {
    const { canceled, filePaths } = await dialog.showOpenDialog({
        properties: ['openFile'],
        filters: [{ name: 'CSV', extensions: ['csv'] }]
    });
    if (!canceled) {
        return filePaths[0];
    }
});