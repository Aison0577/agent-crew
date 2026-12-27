// Follows a growing log file without ever loading all of it. Logs can be hundreds of MB.
import fs from 'node:fs';
const MB = 1 << 20, STAMP = /"timestamp":"(\d{4}-\d\d-\d\dT[\d:.]+Z)"/;

// How far back to begin so that everything since `since` is included.
export function findStart(fd, size, since, min = 4 * MB) {
  for (let span = min; ; span *= 2) {
    const at = Math.max(0, size - span); if (!at || !since) return at;
    const b = Buffer.alloc(Math.min(3 * MB, size - at)); fs.readSync(fd, b, 0, b.length, at);
    const m = STAMP.exec(b.toString('latin1')); if (m && Date.parse(m[1]) < since) return at;
  }
}
export class Tail {
  constructor(file, onRecord, since = 0) { Object.assign(this, { file, onRecord, since, pos: -1, rest: [], skip: false }); }
  read() {
    let fd; try { fd = fs.openSync(this.file, 'r'); } catch { return false; }
    try {
      const size = fs.fstatSync(fd).size;
      if (this.pos < 0 || size < this.pos) { this.pos = findStart(fd, size, this.since); this.skip = this.partial = this.pos > 0; this.rest = []; }
      if (size === this.pos) return false;
      while (this.pos < size) {
        const b = Buffer.allocUnsafe(Math.min(4 * MB, size - this.pos)), n = fs.readSync(fd, b, 0, b.length, this.pos);
        if (!n) break; this.pos += n; this.feed(b.subarray(0, n));
      }
      return true;
    } finally { fs.closeSync(fd); }
  }
  feed(b) {
    let from = 0, nl;
    while ((nl = b.indexOf(10, from)) >= 0) {
      const part = b.subarray(from, nl); from = nl + 1;
      const line = this.rest.length ? Buffer.concat([...this.rest, part]) : part; this.rest = [];
      if (this.skip) { this.skip = false; continue; }
      if (line.includes('"type":"assistant"') || line.includes('"type":"user"')) {
        let r; try { r = JSON.parse(line.toString('utf8')); } catch { continue; } this.onRecord(r);
      }
    }
    if (from < b.length) this.rest.push(Buffer.from(b.subarray(from)));
  }
}
