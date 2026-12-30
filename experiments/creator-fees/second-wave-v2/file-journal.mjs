// Local append-only research file, NOT serverless durability or hosted authorization.
import fs from 'node:fs';
import path from 'node:path';
import { appendResearch as appendEvent, replayResearch as replay } from './research.mjs';
const EMPTY_HEAD = '0'.repeat(64);
const MAX_BYTES = 64000000;
export function readJournal(file, { expectedHead = null } = {}) {
    let text = '';
    try {
        const stat = fs.lstatSync(file);
        if (!stat.isFile() || stat.isSymbolicLink() || stat.size > MAX_BYTES)
            throw Error('UNSAFE_JOURNAL');
        text = fs.readFileSync(file, 'utf8');
    }
    catch (e) {
        if (e.code !== 'ENOENT')
            throw e;
    }
    if (text && !text.endsWith('\n'))
        throw Error('UNCERTAIN_PARTIAL_APPEND');
    const records = text ? text.trimEnd().split('\n').map(line => JSON.parse(line)) : [];
    replay(records, { expectedHead });
    return records;
}
export function appendJournal(file, event, { expectedHead = EMPTY_HEAD } = {}) {
    const lock = file + '.lock';
    let fd;
    // An abandoned lock is uncertain: no automatic deletion, retry or reclamation.
    fs.mkdirSync(lock, { mode: 0o700 });
    try {
        const records = readJournal(file, { expectedHead }), next = appendEvent(records, event), line = JSON.stringify(next.at(-1)) + '\n';
        const bytes = (fs.existsSync(file) ? fs.statSync(file).size : 0) + Buffer.byteLength(line);
        if (bytes > MAX_BYTES)
            throw Error('JOURNAL_CAP');
        fd = fs.openSync(file, fs.constants.O_WRONLY | fs.constants.O_APPEND | fs.constants.O_CREAT | fs.constants.O_NOFOLLOW, 0o600);
        const data = Buffer.from(line);
        let at = 0;
        while (at < data.length)
            at += fs.writeSync(fd, data, at, data.length - at);
        fs.fsyncSync(fd);
        fs.closeSync(fd);
        fd = undefined;
        const dir = fs.openSync(path.dirname(file), 'r');
        try {
            fs.fsyncSync(dir);
        }
        finally {
            fs.closeSync(dir);
        }
        return { head: next.at(-1).hash, sequence: next.length, activate: false };
    }
    finally {
        if (fd !== undefined)
            fs.closeSync(fd);
        fs.rmdirSync(lock);
    }
}
