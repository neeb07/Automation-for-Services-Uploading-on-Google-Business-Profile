const fs = require('fs');
const config = require('./config');
const { readServices } = require('./read-services');

function showStatus() {
  const allServices = readServices();
  
  let log = { completed: [], nameOnly: [], skipped: [], failed: [] };
  if (fs.existsSync(config.LOG_FILE)) {
    try {
      log = JSON.parse(fs.readFileSync(config.LOG_FILE, 'utf-8'));
    } catch {}
  }

  const remaining = allServices.filter(s => 
    !log.completed.includes(s.name) && !log.skipped.includes(s.name)
  );

  console.log('\n' + '='.repeat(50));
  console.log('UPLOAD STATUS');
  console.log('='.repeat(50));
  console.log(`Total services in Excel:  ${allServices.length}`);
  console.log(`Completed (name+desc):    ${log.completed.length}`);
  console.log(`Name added (no desc yet): ${log.nameOnly.length}`);
  console.log(`Skipped (already in GBP): ${log.skipped.length}`);
  console.log(`Failed:                   ${log.failed.length}`);
  console.log(`Remaining:                ${remaining.length}`);
  console.log('='.repeat(50));

  if (log.failed.length > 0) {
    console.log('\nFailed services:');
    log.failed.forEach(f => console.log(`  - ${f.name}`));
  }

  const pct = allServices.length > 0 
    ? Math.round((log.completed.length / allServices.length) * 100) 
    : 0;
  console.log(`\nProgress: ${pct}% complete`);
}

showStatus();
