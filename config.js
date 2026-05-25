module.exports = {
  // CDP connection to your already-running Chrome
  CDP_URL: 'http://127.0.0.1:9222',

  // Your GBP URL - update this to your actual business profile URL
  GBP_URL: 'https://www.google.com/search?q=Virtiqo+(private)+Limited&stick=H4sIAAAAAAAA_-NgU1I1qDBLSjNLNDIyMUq0SEwzMbK0MqhINjRNskgxMjG0TDK0SE41W8QqGZZZVJJZmK-gUVCUWZZYkqqp4JOZm1mSmgIAVc5xVEUAAAA&hl=en&mat=CXcG-bZbIdO-ElYBTVDHnk3IA-cwae9C7mG--wAAAlKTlSYO0at-J01KQi-W5QJnpzbOuUKvaoZlVDA8NGD3nZfOkl6IpyEiJhDCZneisxokGSVohGdVgaRoR1yI4_x_uw&authuser=1',

  // Your Excel file name (must be in same folder as this script)
  EXCEL_FILE: 'services.xlsx',

  // Column names in your Excel sheet (case-insensitive)
  COL_SERVICE_NAME: 'service name',
  COL_DESCRIPTION: 'service description',

  // Timing settings (milliseconds)
  DELAY_AFTER_CLICK: 1500,        // wait after each click
  DELAY_AFTER_SAVE: 3000,         // wait after saving
  DELAY_BETWEEN_SERVICES: 2000,   // wait between each service
  DELAY_POPUP_OPEN: 2000,         // wait for popup to open
  PAGE_LOAD_TIMEOUT: 30000,

  // Batch settings
  BATCH_SIZE: 50,                 // pause after every 50 services
  BATCH_BREAK: 30000,             // 30s break between batches

  // Retry settings
  MAX_RETRIES: 3,

  // Log files
  LOG_FILE: 'upload-log.json',
  EXISTING_SERVICES_FILE: 'existing-services.json',
};
