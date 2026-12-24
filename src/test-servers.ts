import assert from 'node:assert';
import { query } from './osm';
let calls = 0;
globalThis.fetch = async () => ++calls === 1 ? new Response('', { status: 502 }) : Response.json({ elements: [] });
assert.deepEqual(await query('x'), { elements: [] });
assert.equal(calls, 2);
console.log('OK, bascule après un 502');

const { servers } = await import('./osm');
assert.equal(servers('abc123')[0], 'https://overpass-api.de/api/interpreter');
assert.equal(servers('"https://api.overpass.ch/v1/k/interpreter" ')[0], 'https://api.overpass.ch/v1/k/interpreter');
assert.equal(servers('VITE_OVERPASS_URL=https://a.example/i')[0], 'https://a.example/i');
console.log('OK, adresse de serveur vérifiée');
