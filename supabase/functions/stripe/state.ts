export type Sub = { status: string; cancel_at_period_end?: boolean; cancel_at?: number | null; items: { data: { price: { id: string }; current_period_end: number }[] } };
const order = ['active', 'trialing', 'past_due', 'incomplete', 'unpaid', 'canceled'];
const rank = (s: Sub) => (order.indexOf(s.status) + order.length + 1) % (order.length + 1);

export function state(subs: Sub[], plusPrices: string[]) {
  const best = [...subs].sort((a, b) => rank(a) - rank(b))[0];
  if (!best) return { plan: 'free', status: 'none', period_end: null, cancel_at_end: false };
  const item = best.items.data[0];
  const paid = ['active', 'trialing', 'past_due'].includes(best.status) && plusPrices.includes(item.price.id);
  return {
    plan: paid ? 'plus' : 'free',
    status: best.status,
    period_end: new Date(item.current_period_end * 1000).toISOString(),
    cancel_at_end: Boolean(best.cancel_at_period_end || best.cancel_at),
  };
}
