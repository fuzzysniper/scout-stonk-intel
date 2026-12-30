// Explicit local files only. No provider imports, scheduling, database or runtime credentials.
import fs from 'node:fs';
import { appendJournal, readJournal } from './file-journal.mjs';
import { researchSummary } from './research.mjs';
export function main(args) {
    const [operation, journal, eventOrHead, head, ...extra] = args;
    if (extra.length || !['append', 'report'].includes(operation) || !journal)
        throw Error('ARGUMENTS');
    if (operation === 'report') {
        if (head || eventOrHead && !/^[a-f0-9]{64}$/.test(eventOrHead))
            throw Error('HEAD');
        return researchSummary(readJournal(journal, { expectedHead: eventOrHead ?? null }), { expectedHead: eventOrHead ?? null });
    }
    if (!eventOrHead || !head || !/^[a-f0-9]{64}$/.test(head))
        throw Error('EXPLICIT_PREVIOUS_HEAD_REQUIRED');
    const stat = fs.lstatSync(eventOrHead);
    if (!stat.isFile() || stat.isSymbolicLink() || stat.size > 16000000)
        throw Error('EVENT_FILE');
    return appendJournal(journal, JSON.parse(fs.readFileSync(eventOrHead, 'utf8')), { expectedHead: head });
}
if (process.argv[1] && new URL(import.meta.url).pathname === process.argv[1]) {
    try {
        console.log(JSON.stringify(main(process.argv.slice(2)), null, 2));
    }
    catch {
        console.error('LOCAL_RESEARCH_HOLD');
        process.exitCode = 1;
    }
}
