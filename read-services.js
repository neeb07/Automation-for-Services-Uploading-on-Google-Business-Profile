const XLSX = require('xlsx');
const path = require('path');
const config = require('./config');

function readServices() {
  const filePath = path.join(__dirname, config.EXCEL_FILE);

  if (!require('fs').existsSync(filePath)) {
    console.error(`ERROR: Excel file not found: ${filePath}`);
    console.error(`Make sure "${config.EXCEL_FILE}" is in the same folder as this script.`);
    process.exit(1);
  }

  const workbook = XLSX.readFile(filePath);
  const sheetName = workbook.SheetNames[0];
  const sheet = workbook.Sheets[sheetName];
  const rows = XLSX.utils.sheet_to_json(sheet, { defval: '' });

  if (rows.length === 0) {
    console.error('ERROR: Excel file is empty or has no data rows.');
    process.exit(1);
  }

  // Find the correct column names (case-insensitive)
  const headers = Object.keys(rows[0]);
  
  const nameCol = headers.find(h => h.toLowerCase().trim() === config.COL_SERVICE_NAME.toLowerCase());
  const descCol = headers.find(h => h.toLowerCase().trim() === config.COL_DESCRIPTION.toLowerCase());

  if (!nameCol) {
    console.error(`ERROR: Could not find column "${config.COL_SERVICE_NAME}" in Excel.`);
    console.error(`Available columns: ${headers.join(', ')}`);
    process.exit(1);
  }

  const services = rows
    .map(row => ({
      name: String(row[nameCol] || '').trim(),
      description: descCol ? String(row[descCol] || '').trim() : '',
    }))
    .filter(s => s.name.length > 0);

  console.log(`Read ${services.length} services from Excel.`);
  if (descCol) {
    const withDesc = services.filter(s => s.description.length > 0).length;
    console.log(`  - ${withDesc} have descriptions`);
    console.log(`  - ${services.length - withDesc} have no description`);
  } else {
    console.log(`  WARNING: No description column found ("${config.COL_DESCRIPTION}")`);
  }

  return services;
}

module.exports = { readServices };
