const { chromium } = require('playwright');
const fs = require('fs');
const config = require('./config');

async function scrapeExisting() {
  console.log('='.repeat(60));
  console.log('  SCRAPING EXISTING SERVICES FROM GBP');
  console.log('='.repeat(60));

  console.log(`\nConnecting to Chrome at ${config.CDP_URL}...`);
  let browser;
  try {
    browser = await chromium.connectOverCDP(config.CDP_URL);
  } catch (e) {
    console.error('\nERROR: Could not connect to Chrome!');
    console.error('Launch Chrome with --remote-debugging-port=9222 first.');
    process.exit(1);
  }

  const context = browser.contexts()[0];
  const page = await context.newPage();
  page.setDefaultTimeout(config.PAGE_LOAD_TIMEOUT);

  try {
    console.log('Opening GBP...');
    await page.goto(config.GBP_URL, { waitUntil: 'networkidle' });
    await page.waitForTimeout(3000);

    // Open Services popup
    const servicesBtn = page.locator('button:has-text("Services")').first();
    await servicesBtn.waitFor({ timeout: 10000 });
    await servicesBtn.click();
    await page.waitForTimeout(2000);

    // Wait for popup
    await page.waitForSelector('text=Add more services', { timeout: 10000 });
    console.log('Services popup opened. Scraping...');

    // Scrape all service names visible in the list
    await page.waitForTimeout(2000);
    
    const serviceNames = await page.evaluate(() => {
      const names = [];
      // Get all list items in the services popup
      document.querySelectorAll('li, [role="listitem"]').forEach(el => {
        const text = el.innerText?.trim().split('\n')[0];
        if (text && text.length > 0 && text.length < 200) {
          names.push(text);
        }
      });
      return [...new Set(names)];
    });

    console.log(`\nFound ${serviceNames.length} services already in GBP:`);
    serviceNames.forEach((s, i) => console.log(`  ${i + 1}. ${s}`));

    // Save to file
    const data = {
      scrapedAt: new Date().toISOString(),
      count: serviceNames.length,
      services: serviceNames,
    };

    fs.writeFileSync(config.EXISTING_SERVICES_FILE, JSON.stringify(data, null, 2));
    console.log(`\nSaved to ${config.EXISTING_SERVICES_FILE}`);
    console.log('Run "npm run upload" now to upload without duplicates.');

  } catch (error) {
    console.error(`Error: ${error.message}`);
  } finally {
    await page.close();
  }
}

scrapeExisting();
