const uploadBtn = document.getElementById('upload-btn');
const startStopBtn = document.getElementById('start-stop-btn');
const fileNameSpan = document.getElementById('file-name');
const logsTableBody = document.querySelector('#logs-table tbody');
const statusBar = document.getElementById('status-bar');

let csvFilePath = null;
let isRunning = false;

uploadBtn.addEventListener('click', async () => {
    csvFilePath = await window.api.openFileDialog();
    if (csvFilePath) {
        fileNameSpan.textContent = csvFilePath.split('\\').pop().split('/').pop();
    }
});

startStopBtn.addEventListener('click', () => {
    if (!csvFilePath && !isRunning) {
        alert('Please upload a CSV file first.');
        return;
    }
    
    isRunning = !isRunning;
    updateButtonState();
    
    window.api.toggleAutomation({ filePath: csvFilePath });
});

function updateButtonState() {
    if (isRunning) {
        startStopBtn.textContent = 'Stop Automation';
        startStopBtn.classList.add('running');
    } else {
        startStopBtn.textContent = 'Start Automation';
        startStopBtn.classList.remove('running');
    }
}

// لاگز اور نتائج کو UI میں شامل کرنا
window.api.onLogUpdate((log) => {
    console.log(log.message);
    statusBar.textContent = `[${log.status}] ${log.message}`;
});

window.api.onResultUpdate((result) => {
    const row = logsTableBody.insertRow(0); // سب سے اوپر نئی رو شامل کریں
    row.innerHTML = `
        <td>${new Date(result.timestamp).toLocaleString()}</td>
        <td>${result.passportNumber}</td>
        <td>${result.assignedCenter}</td>
        <td><span class="status-${result.status}">${result.status}</span></td>
    `;
});

window.api.onAutomationFinished(() => {
    isRunning = false;
    updateButtonState();
    statusBar.textContent = 'Process finished. Ready to start again.';
});