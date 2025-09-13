const { chromium } = require('playwright');

async function runAutomation(passportData, settings, logToUI) {
    const browser = await chromium.launch({ headless: false }); // headless: false تاکہ براؤزر نظر آئے
    const context = await browser.newContext();
    const page = await context.newPage();

    let result = {
        passportNumber: passportData.passportNumber,
        assignedCenter: 'N/A',
        status: 'Skipped',
        timestamp: new Date().toISOString(),
    };

    try {
        logToUI({ status: 'NAVIGATING', message: 'Opening Wafid booking page...' });
        await page.goto('https://wafid.com/book-appointment/', { waitUntil: 'networkidle' });

        // --- Step 1: فارم بھرنا ---
        logToUI({ status: 'FILLING_FORM', message: 'Filling appointment form...' });
        await page.locator('input[name="passport_no"]').fill(passportData.passportNumber);
        await page.locator('input[name="confirm_passport_no"]').fill(passportData.passportNumber);
        
        // یہاں دیگر فیلڈز کو بھی اسی طرح بھریں
        // مثال: await page.locator('input[name="firstName"]').fill(passportData.firstName);
        // await page.locator('input[name="date_of_birth"]').fill(passportData.dob);
        
        await page.locator('#by_self').check(); // 'By Self' کو منتخب کرنا
        
        // --- Step 2: نیٹ ورک کی درخواست کو روکنا ---
        logToUI({ status: 'INTERCEPTING', message: 'Waiting to intercept medical center assignment...' });

        // ایک Promise بنائیں جو نیٹ ورک ریسپانس آنے پر resolve ہو
        const centerPromise = new Promise((resolve, reject) => {
            page.on('response', async (response) => {
                // یہ وہ URL ہے جو سینٹر کی معلومات واپس کرتا ہے (اسے اپ ڈیٹ کرنے کی ضرورت پڑ سکتی ہے)
                if (response.url().includes('/api/get-medical-center')) { 
                    try {
                        const jsonResponse = await response.json();
                        // jsonResponse.centerName یا جو بھی درست پراپرٹی ہو
                        const centerName = jsonResponse.centerName; 
                        logToUI({ status: 'INTERCEPTED', message: `Assigned Center: ${centerName}` });
                        resolve(centerName);
                    } catch (err) {
                        reject(new Error('Failed to parse center response.'));
                    }
                }
            });
        });

        // فارم جمع کرائیں
        await page.locator('button[type="submit"]').click();

        // اسائنڈ سینٹر کا انتظار کریں
        const assignedCenter = await Promise.race([
            centerPromise,
            new Promise((_, reject) => setTimeout(() => reject(new Error('Timeout: Did not get center info in 30 seconds.')), 30000))
        ]);
        
        result.assignedCenter = assignedCenter;

        // --- Step 3: فیصلہ کرنا ---
        if (assignedCenter.toLowerCase().trim() === settings.targetCenter.toLowerCase().trim()) {
            logToUI({ status: 'SUCCESS', message: 'Target center matched! Proceeding to payment.' });
            result.status = 'Paid';
            
            // یہاں ادائیگی کا کوڈ آئے گا
            // await page.locator('#payment-button').click();
            // ... پیمنٹ کی تفصیلات بھریں ...

            // ابھی کے لیے، ہم صرف لاگ کریں گے
            await new Promise(resolve => setTimeout(resolve, 5000)); // 5 سیکنڈ انتظار کریں

        } else {
            logToUI({ status: 'SKIPPED', message: `Center mismatch. Target: "${settings.targetCenter}", Assigned: "${assignedCenter}". Skipping payment.` });
            result.status = 'Skipped';
        }

    } catch (error) {
        logToUI({ status: 'ERROR', message: `Bot Error: ${error.message}` });
        result.status = 'Error';
    } finally {
        await browser.close();
    }
    
    return result;
}

module.exports = { runAutomation };