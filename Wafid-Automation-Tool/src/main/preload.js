const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('api', {
    // Settings
    getSettings: () => ipcRenderer.invoke('get-settings'),
    saveSettings: (settings) => ipcRenderer.invoke('save-settings', settings),

    // Automation Control
    toggleAutomation: (data) => ipcRenderer.send('toggle-automation', data),
    onLogUpdate: (callback) => ipcRenderer.on('log-update', (event, ...args) => callback(...args)),
    onResultUpdate: (callback) => ipcRenderer.on('result-update', (event, ...args) => callback(...args)),
    onAutomationFinished: (callback) => ipcRenderer.on('automation-finished', () => callback()),

    // File Dialog
    openFileDialog: () => ipcRenderer.invoke('open-file-dialog'),
});