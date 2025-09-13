const targetCenterInput = document.getElementById('target-center');
const captchaKeyInput = document.getElementById('captcha-key');
const proxyDetailsInput = document.getElementById('proxy-details');
const saveBtn = document.getElementById('save-btn');
const saveStatus = document.getElementById('save-status');

// پہلے سے محفوظ شدہ سیٹنگز لوڈ کریں
window.api.getSettings().then(settings => {
    targetCenterInput.value = settings.targetCenter || '';
    captchaKeyInput.value = settings.captchaKey || '';
    proxyDetailsInput.value = settings.proxyDetails || '';
});

saveBtn.addEventListener('click', async () => {
    const settings = {
        targetCenter: targetCenterInput.value,
        captchaKey: captchaKeyInput.value,
        proxyDetails: proxyDetailsInput.value,
    };
    await window.api.saveSettings(settings);
    saveStatus.textContent = 'Settings saved successfully!';
    setTimeout(() => saveStatus.textContent = '', 3000);
});