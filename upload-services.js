const { chromium } = require('playwright');
const fs = require('fs');
const config = require('./config');
const { readServices } = require('./read-services');
const { Logger } = require('./logger');

const isDryRun = process.argv.includes('--dry-run');

function now() {
  return new Date().toLocaleTimeString();
}

function randomDelay(base) {
  return base + Math.floor(Math.random() * 1000);
}

// ─── EXACT FLOW FROM SCREENSHOTS ────────────────────────────────────────────
//
// Screen 1: Services popup is open — shows existing services + "Add more services"
// Screen 2: Click "Add more services" → shows suggested services + "Add custom service"
// Screen 3: Click "Add custom service" → shows text input box (0/120)
// Screen 4: Type name → click Save → back to Services list (new service visible)
// Screen 5: Click on the new service row → "Edit service details" opens
//           Has: Service field, Price, Service description textarea, Save button
//
// ────────────────────────────────────────────────────────────────────────────

async function openServicesPopup(page) {
  // Bring the tab to front and reload if needed
  await page.bringToFront();
  await page.waitForTimeout(1000);

  // Only navigate if not already on GBP
  if (!page.url().includes('business.google.com')) {
    console.log(`[${now()}] Navigating to GBP...`);
    await page.goto(config.GBP_URL, { waitUntil: 'networkidle', timeout: config.PAGE_LOAD_TIMEOUT });
    await page.waitForTimeout(3000);
  }

  console.log(`[${now()}] Clicking Services button...`);
  const servicesBtn = page.locator('button:has-text("Services")').first();
  await servicesBtn.waitFor({ timeout: 10000 });
  await servicesBtn.click();
  await page.waitForTimeout(config.DELAY_POPUP_OPEN);

await page.waitForSelector('button[aria-label*="Add more services"]', { timeout: 10000 });
  console.log(`[${now()}] Services popup opened.`);
}

async function addServiceName(page, serviceName) {
  // STEP 1: Click "Add more services" (visible in Screen 1)
  const addMoreBtn = page.locator('button[aria-label*="Add more services"]').first();
await addMoreBtn.waitFor({ timeout: 10000 });
await addMoreBtn.click();
  await page.waitForTimeout(config.DELAY_AFTER_CLICK);

  // STEP 2: Now on Screen 2 — click "+ Add custom service"
  const addCustomBtn = page.locator('text=Add custom service').first();
  await addCustomBtn.waitFor({ timeout: 10000 });
  await addCustomBtn.click();
  await page.waitForTimeout(config.DELAY_AFTER_CLICK);

  // STEP 3: Now on Screen 3 — text input appears (0/120)
  // The input field for the service name
  const nameInput = page.locator('input[type="text"]').filter({ hasText: '' }).first();
  
  // Try different selectors for the input
  let inputField;
  try {
    // Try by character counter nearby (0/120 text means this is the name input)
    inputField = page.locator('input').first();
    await inputField.waitFor({ timeout: 5000 });
  } catch {
    // Fallback
    inputField = page.locator('input[type="text"], input:not([type])').first();
    await inputField.waitFor({ timeout: 5000 });
  }

  await inputField.click();
  await inputField.fill(serviceName);
  await page.waitForTimeout(config.DELAY_AFTER_CLICK);

  // STEP 4: Click Save button
  const saveBtn = page.locator('button:has-text("Save")').first();
  await saveBtn.waitFor({ timeout: 5000 });
  await saveBtn.click();
  await page.waitForTimeout(config.DELAY_AFTER_SAVE);

  // Now back to Screen 4 — Services list with new service visible
  // Wait for "Add more services" to confirm we're back on the list
  await page.waitForSelector('text=Add more services', { timeout: 10000 });
  console.log(`         + Name saved: "${serviceName}"`);
}

async function addServiceDescription(page, serviceName, description) {
  // STEP 5: Find and click on the service row we just added (Screen 4)
  // The service appears as a row with the service name text
  await page.waitForTimeout(1500);

  // Look for the service row — it's a clickable item with the service name
  // From screenshot: each service row has a ">" arrow on the right
  const serviceRow = page.locator(`text="${serviceName}"`).first();
  
  let rowFound = false;
  try {
    await serviceRow.waitFor({ timeout: 8000 });
    rowFound = await serviceRow.isVisible();
  } catch {
    rowFound = false;
  }

  if (!rowFound) {
    // Try partial match
    try {
      const partialRow = page.locator(`li:has-text("${serviceName}"), div:has-text("${serviceName}")`).first();
      await partialRow.waitFor({ timeout: 5000 });
      rowFound = await partialRow.isVisible();
      if (rowFound) await partialRow.click();
    } catch {
      console.log(`         ! Could not find service row for "${serviceName}" — skipping description`);
      return false;
    }
  } else {
    await serviceRow.click();
  }

  await page.waitForTimeout(config.DELAY_AFTER_CLICK);

  // STEP 6: Now on Screen 5 — "Edit service details"
  // Wait for the description textarea to appear
  // From screenshot: label is "Service description"
  let descField;
  try {
    descField = page.locator('textarea[aria-label="Service description"], textarea').first();
    await descField.waitFor({ timeout: 8000 });
  } catch {
    console.log(`         ! Description field not found for "${serviceName}"`);
    // Try to go back
    try {
      await page.locator('button[aria-label="Back"], button:has-text("Cancel")').first().click();
      await page.waitForTimeout(config.DELAY_AFTER_CLICK);
    } catch {}
    return false;
  }

  // Clear and fill the description
  await descField.click();
  await descField.fill(description);
  await page.waitForTimeout(config.DELAY_AFTER_CLICK);

  // STEP 7: Click Save (the blue Save button at bottom right of Screen 5)
  const saveBtn = page.locator('button:has-text("Save")').first();
  await saveBtn.waitFor({ timeout: 5000 });
  await saveBtn.click();
  await page.waitForTimeout(config.DELAY_AFTER_SAVE);

  // Back to Services list — wait for "Add more services"
  await page.waitForSelector('text=Add more services', { timeout: 10000 });
  console.log(`         + Description saved`);
  return true;
}

async function uploadServices() {
  console.log('='.repeat(60));
  console.log(isDryRun ? '  DRY RUN MODE — nothing will be uploaded' : '  UPLOADING SERVICES TO GOOGLE BUSINESS PROFILE');
  console.log('='.repeat(60));

  const allServices = readServices();
  const logger = new Logger();

  // Load existing services for deduplication
  let existingServices = new Set();
  if (fs.existsSync(config.EXISTING_SERVICES_FILE)) {
    try {
      const data = JSON.parse(fs.readFileSync(config.EXISTING_SERVICES_FILE, 'utf-8'));
      existingServices = new Set(data.services.map(s => s.toLowerCase().trim()));
      console.log(`Loaded ${existingServices.size} existing services for dedup.`);
    } catch {
      console.log('Could not load existing services file — skipping dedup.');
    }
  }

  // Filter what needs to be uploaded
  const servicesToUpload = allServices.filter(service => {
    const key = service.name.toLowerCase().trim();
    if (logger.isCompleted(service.name)) return false;
    if (existingServices.has(key)) {
      logger.markSkipped(service.name);
      return false;
    }
    return true;
  });

  console.log(`\nTotal in Excel:     ${allServices.length}`);
  console.log(`Already completed:  ${logger.log.completed.length}`);
  console.log(`Already in GBP:     ${logger.log.skipped.length}`);
  console.log(`To upload now:      ${servicesToUpload.length}\n`);

  if (servicesToUpload.length === 0) {
    console.log('Nothing left to upload!');
    logger.printSummary();
    return;
  }

  if (isDryRun) {
    console.log('First 20 services that would be uploaded:');
    servicesToUpload.slice(0, 20).forEach((s, i) => {
      console.log(`  ${i + 1}. ${s.name}${s.description ? ' (has description)' : ''}`);
    });
    if (servicesToUpload.length > 20) {
      console.log(`  ... and ${servicesToUpload.length - 20} more.`);
    }
    return;
  }

  // Connect to already-running Chrome (launched with --remote-debugging-port=9222)
  console.log(`Connecting to Chrome at ${config.CDP_URL}...`);
  let browser;
  try {
    browser = await chromium.connectOverCDP(config.CDP_URL);
  } catch (e) {
    console.error('\nERROR: Could not connect to Chrome!');
    console.error('Make sure you launched Chrome with this command first:');
    console.error('"C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe" --remote-debugging-port=9222 --user-data-dir="C:\\chrome-debug-session"');
    console.error('\nThen log into Google and go to business.google.com before running this script.');
    process.exit(1);
  }

  const context = browser.contexts()[0];

// Find the existing GBP tab instead of opening a new one
const pages = context.pages();
let page = pages.find(p => p.url().includes('business.google.com'));

if (!page) {
  // No GBP tab found — open one
  page = pages[0] || await context.newPage();
  await page.goto(config.GBP_URL, { waitUntil: 'networkidle' });
  await page.waitForTimeout(3000);
} else {
  console.log(`[${now()}] Found existing GBP tab: ${page.url()}`);
  await page.bringToFront();
  await page.waitForTimeout(1000);
}
  page.setDefaultTimeout(config.PAGE_LOAD_TIMEOUT);

  try {
    // Open GBP and the Services popup
    await openServicesPopup(page);

    let processedCount = 0;

    for (let i = 0; i < servicesToUpload.length; i++) {
      const service = servicesToUpload[i];
      const num = `[${i + 1}/${servicesToUpload.length}]`;

      // Batch break
      if (processedCount > 0 && processedCount % config.BATCH_SIZE === 0) {
        console.log(`\n--- Batch break (${config.BATCH_BREAK / 1000}s) ---\n`);
        await page.waitForTimeout(config.BATCH_BREAK);
      }

      console.log(`[${now()}] ${num} "${service.name}"`);

      let retries = 0;
      let success = false;

      while (retries < config.MAX_RETRIES && !success) {
        try {

          // ── STEP A: Add the service name ──────────────────────────
          if (!logger.isNameOnly(service.name)) {
            await addServiceName(page, service.name);
            logger.markNameAdded(service.name);
          } else {
            console.log(`         ~ Name already added, going to description...`);
          }

          // ── STEP B: Add description (if any) ─────────────────────
          if (service.description) {
            await addServiceDescription(page, service.name, service.description);
          } else {
            console.log(`         - No description for this service`);
          }

          logger.markCompleted(service.name);
          success = true;
          processedCount++;

          // Random delay between services
          await page.waitForTimeout(randomDelay(config.DELAY_BETWEEN_SERVICES));

        } catch (error) {
          retries++;
          console.log(`         x Error (${retries}/${config.MAX_RETRIES}): ${error.message.split('\n')[0]}`);

          if (retries < config.MAX_RETRIES) {
            console.log(`         ~ Retrying in 5s...`);
            await page.waitForTimeout(5000);

            // Try to recover — reopen the services popup
            try {
              await openServicesPopup(page);
            } catch (recoveryError) {
              console.log(`         x Recovery failed: ${recoveryError.message.split('\n')[0]}`);
            }
          } else {
            console.log(`         x FAILED after ${config.MAX_RETRIES} retries — moving on`);
            logger.markFailed(service.name, error.message.split('\n')[0]);
          }
        }
      }
    }

  } catch (fatalError) {
    console.error(`\nFatal error: ${fatalError.message}`);
    console.log('Progress has been saved. Re-run the script to resume.');
  } finally {
    logger.printSummary();
    await page.close();
    console.log('\nDone. Check upload-log.json for full details.');
  }
}

uploadServices();
