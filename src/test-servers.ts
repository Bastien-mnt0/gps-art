import assert from 'node:assert';
import { query } from './osm';
let calls = 0;
globalThis.fetch = async () => ++calls === 1 ? new Response('', { status: 502 }) : Response.json({ elements: [] });
assert.deepEqual(await query('x'), { elements: [] });
assert.equal(calls, 2);
console.log('OK, bascule après un 502');
