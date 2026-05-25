const fs = require('fs');
const config = require('./config');

class Logger {
  constructor() {
    this.logFile = config.LOG_FILE;
    this.log = this._load();
  }

  _load() {
    if (fs.existsSync(this.logFile)) {
      try {
        return JSON.parse(fs.readFileSync(this.logFile, 'utf-8'));
      } catch {
        return this._empty();
      }
    }
    return this._empty();
  }

  _empty() {
    return { completed: [], nameOnly: [], skipped: [], failed: [] };
  }

  _save() {
    fs.writeFileSync(this.logFile, JSON.stringify(this.log, null, 2));
  }

  isCompleted(name) {
    return this.log.completed.includes(name);
  }

  isNameOnly(name) {
    return this.log.nameOnly.includes(name);
  }

  markNameAdded(name) {
    if (!this.log.nameOnly.includes(name)) {
      this.log.nameOnly.push(name);
      this._save();
    }
  }

  markCompleted(name) {
    // Remove from nameOnly if it was there
    this.log.nameOnly = this.log.nameOnly.filter(n => n !== name);
    if (!this.log.completed.includes(name)) {
      this.log.completed.push(name);
      this._save();
    }
  }

  markSkipped(name) {
    if (!this.log.skipped.includes(name)) {
      this.log.skipped.push(name);
      this._save();
    }
  }

  markFailed(name, reason) {
    this.log.failed.push({ name, reason, time: new Date().toISOString() });
    this._save();
  }

  printSummary() {
    console.log('\n' + '='.repeat(50));
    console.log('SUMMARY');
    console.log('='.repeat(50));
    console.log(`Completed:  ${this.log.completed.length}`);
    console.log(`Skipped:    ${this.log.skipped.length} (already in GBP)`);
    console.log(`Failed:     ${this.log.failed.length}`);
    if (this.log.failed.length > 0) {
      console.log('\nFailed services:');
      this.log.failed.forEach(f => console.log(`  - ${f.name}: ${f.reason}`));
    }
    console.log('='.repeat(50));
  }
}

module.exports = { Logger };
