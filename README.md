# GBP Service Uploader v2.0

Uploads services from your Excel file to Google Business Profile automatically.

---

## SETUP (do this once)

### Step 1 — Install dependencies
Open CMD in this folder and run:
```
npm install
```

### Step 2 — Add your Excel file
Copy your Excel file into this folder and rename it to:
```
services.xlsx
```
Make sure it has these two column headers (exact names):
- `service name`
- `service description`

### Step 3 — Launch Chrome with debug port
Open CMD and run this command:
```
"C:\Program Files\Google\Chrome\Application\chrome.exe" --remote-debugging-port=9222 --user-data-dir="C:\chrome-debug-session"
```
> If Chrome is installed elsewhere, update the path accordingly.

In the Chrome window that opens:
1. Log into your Google account
2. Go to https://business.google.com
3. Make sure your business dashboard is visible

**Keep this Chrome window open while the script runs.**

---

## RUNNING THE UPLOAD

### Check what will be uploaded (safe, no changes made)
```
npm run upload:dry-run
```

### Start uploading
```
npm run upload
```

The script will:
1. Open the Services popup on your GBP
2. Click "+ Add more services"
3. Click "+ Add custom service"
4. Type the service name → Save
5. Click on the saved service row
6. Add the description → Save
7. Repeat for all services

### Check progress anytime
```
npm run status
```

---

## RESUMING AFTER A CRASH

Just run `npm run upload` again. The script saves progress after every service and automatically skips completed ones.

---

## PREVENTING DUPLICATES

Before first run, scrape existing services:
```
npm run scrape-existing
```
This saves your current GBP services to `existing-services.json` and the uploader will skip them automatically.

---

## FILES EXPLAINED

| File | Purpose |
|------|---------|
| `services.xlsx` | Your Excel file with service names and descriptions |
| `upload-log.json` | Auto-created — tracks completed/failed services |
| `existing-services.json` | Created by scrape-existing — list of services already in GBP |
| `config.js` | Settings (timing, file names, etc.) |

---

## TROUBLESHOOTING

**"Could not connect to Chrome"**
→ Chrome is not running with the debug port. Run the Step 3 command again.

**"Services button not found"**
→ You're not on the GBP dashboard. Make sure business.google.com is open in Chrome.

**Script keeps failing on same service**
→ Check `upload-log.json` for the error. The service name may be too long (120 char limit).

**Want to reset and start over?**
→ Delete `upload-log.json` and run again.
