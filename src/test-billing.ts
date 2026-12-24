import assert from 'node:assert';
import { state, type Sub } from '../supabase/functions/stripe/state';
const sub = (status: string, price = 'p'): Sub => ({ status, items: { data: [{ price: { id: price }, current_period_end: 0 }] } });
assert.equal(state([], ['p']).plan, 'free');
assert.equal(state([sub('canceled'), sub('active')], ['p']).plan, 'plus');
assert.equal(state([sub('incomplete')], ['p']).plan, 'free');
assert.equal(state([sub('active', 'autre')], ['p']).plan, 'free');
assert(state([{ ...sub('active'), cancel_at_period_end: true }], ['p']).cancel_at_end);
console.log('OK, droits selon l’abonnement');
