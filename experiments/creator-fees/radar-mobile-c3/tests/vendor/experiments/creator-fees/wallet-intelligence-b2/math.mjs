// Exact rational accounting in 10^-12 USD atoms. No fractional-lot rounding loss.
export const need = (ok, code) => { if (!ok)
    throw Error(code); };
export function raw(value) {
    need(typeof value === 'string' && /^(0|[1-9][0-9]{0,19})$/.test(value), 'RAW_UNITS');
    const n = BigInt(value);
    need(n <= 18446744073709551615n, 'RAW_OVERFLOW');
    return n;
}
const gcd = (a, b) => { a = a < 0n ? -a : a; while (b)
    [a, b] = [b, a % b]; return a; };
export function r(n = 0n, d = 1n) {
    need(typeof n === 'bigint' && typeof d === 'bigint' && d > 0n, 'RATIONAL');
    const g = gcd(n, d);
    return [n / g, d / g];
}
export const add = (a, b) => a === null || b === null ? null : r(a[0] * b[1] + b[0] * a[1], a[1] * b[1]);
export const neg = a => a === null ? null : [-a[0], a[1]];
export const sub = (a, b) => add(a, neg(b));
export const times = (a, n, d = 1n) => a === null ? null : r(a[0] * n, a[1] * d);
export const sum = a => a.reduce(add, r());
export const number = a => a === null ? null : Number(a[0]) / Number(a[1]);
export const finite = n => Number.isFinite(n) ? n : null;
export const usd = a => a === null ? null : { numeratorAtoms: a[0].toString(), denominator: a[1].toString(), scale: 12, approximate: finite(number(a) / 1e12) };
export const fraction = (a, b) => b > 0n ? Number(a) / Number(b) : null;
export const median = values => { const s = [...values].sort((a, b) => a - b); return s.length ? s[(s.length - 1) >> 1] / 2 + s[s.length >> 1] / 2 : null; };
export const mean = values => values.length ? finite(values.reduce((n, v) => n + v / values.length, 0)) : null;
