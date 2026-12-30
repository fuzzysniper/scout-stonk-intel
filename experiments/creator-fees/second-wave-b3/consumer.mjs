import { VERSION, RESEARCH_WALLETS, ANSWER_STATES } from './policy.mjs';
import { plain } from '../wallet-intelligence-b2/input.mjs';
import { need } from '../wallet-intelligence-b2/math.mjs';
const keys = ['launchSelling', 'sellableInventory', 'independentLargeBuyers', 'buyerBreadth', 'walletHistory'];
export function consumerCard(report) {
  try {
    plain(report);
    need(report?.version === VERSION && report.activate === false && report.genuineValidatedPositions === 0 && ['SYNTHETIC_RESEARCH_ONLY', 'INSUFFICIENT EVIDENCE'].includes(report.state), 'REPORT_VERSION');
    need(['observedAt', 'evaluatedAt'].every(k => report[k] === null || Number.isSafeInteger(report[k]) && report[k] > 0) && (report.observedAt === null || report.evaluatedAt === null || report.observedAt <= report.evaluatedAt), 'REPORT_CLOCK');
    const questions = keys.map(id => {
      const q = report.answers[id];
      need(q && ANSWER_STATES[id].includes(q.state) && typeof q.summary === 'string' && q.summary.length <= 400 && Array.isArray(q.unknowns) && q.unknowns.every(x => /^[A-Za-z0-9_]+$/.test(x)) && Array.isArray(q.invalidationConditions) && q.invalidationConditions.every(x => /^[A-Z_]+$/.test(x)), 'ANSWER');
      const x = q.sourceClocks;
      need(x && ['latestReceiptAt', 'oldestSourceAt', 'latestSourceAt'].every(k => x[k] === null || Number.isSafeInteger(x[k]) && x[k] > 0) && Number.isSafeInteger(x.unknownSourceClocks) && x.unknownSourceClocks >= 0, 'CLOCK');
      return { id, state: q.state, summary: q.summary, sourceClocks: { latestReceiptAt: x.latestReceiptAt, oldestSourceAt: x.oldestSourceAt, latestSourceAt: x.latestSourceAt, unknownSourceClocks: x.unknownSourceClocks }, unknowns: [...q.unknowns], invalidationConditions: [...q.invalidationConditions], detailsKey: 'answers.' + id };
    });
    return { version: 'scout-decision-card/1', mode: report.state === 'SYNTHETIC_RESEARCH_ONLY' ? 'SYNTHETIC' : 'UNAVAILABLE', observedAt: report.observedAt, evaluatedAt: report.evaluatedAt, questions, researchWallets: [...RESEARCH_WALLETS], notice: report.state === 'SYNTHETIC_RESEARCH_ONLY' ? 'Synthetic research demonstration. No verified wallet performance or prediction.' : 'Verified receipt integration is unavailable. Unknown does not mean zero.', genuineValidatedPositions: 0, activate: false };
  } catch { return { version: 'scout-decision-card/1', mode: 'UNAVAILABLE', questions: [], notice: 'Invalid or unsupported decision evidence.', genuineValidatedPositions: 0, activate: false }; }
}
