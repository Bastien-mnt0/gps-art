import Stripe from 'npm:stripe@23.3.0';
import { createClient } from 'npm:@supabase/supabase-js@2';
import { state } from './state.ts';

const env = (k: string) => Deno.env.get(k)!;
const stripe = new Stripe(env('STRIPE_SECRET_KEY'));
const db = createClient(env('SUPABASE_URL'), env('SUPABASE_SERVICE_ROLE_KEY'));
const site = env('SITE_URL');
const prices: Record<string, string> = { month: env('STRIPE_PRICE_PLUS_MONTH'), year: env('STRIPE_PRICE_PLUS_YEAR') };
const cors = { 'Access-Control-Allow-Origin': new URL(site).origin, 'Access-Control-Allow-Headers': 'authorization, content-type, apikey, x-client-info' };
const reply = (body: unknown, status = 200) => Response.json(body, { status, headers: cors });

async function sync(customer: string) {
  const { data } = await stripe.subscriptions.list({ customer, status: 'all', limit: 20 });
  const { error } = await db.from('subscriptions').update({ ...state(data, Object.values(prices)), updated_at: new Date().toISOString() }).eq('customer_id', customer);
  if (error) throw error;
}

async function webhook(req: Request) {
  let event;
  try {
    event = await stripe.webhooks.constructEventAsync(await req.text(), req.headers.get('stripe-signature')!, env('STRIPE_WEBHOOK_SECRET'));
  } catch {
    return reply({ error: 'signature' }, 400);
  }
  const object = event.data.object as { customer?: string };
  if (object.customer && /^(checkout\.session|customer\.subscription|invoice)\./.test(event.type)) await sync(object.customer);
  return reply({ received: true });
}

Deno.serve(async req => {
  if (req.method === 'OPTIONS') return new Response(null, { headers: cors });
  if (req.method !== 'POST') return reply({ error: 'method' }, 405);
  try {
    if (req.headers.has('stripe-signature')) return await webhook(req);
    const token = req.headers.get('authorization')?.replace('Bearer ', '') ?? '';
    const { data: { user } } = await db.auth.getUser(token);
    if (!user) return reply({ error: 'Connectez-vous.' }, 401);
    const { action, interval } = await req.json();
    const { data: row } = await db.from('subscriptions').select().eq('user_id', user.id).maybeSingle();
    let customer: string | undefined = row?.customer_id;
    if (!customer) {
      customer = (await stripe.customers.create({ email: user.email, metadata: { user_id: user.id } }, { idempotencyKey: `customer-${user.id}` })).id;
      const { error } = await db.from('subscriptions').upsert({ user_id: user.id, customer_id: customer });
      if (error) throw error;
    }
    if (action === 'portal' || (action === 'checkout' && row?.plan === 'plus'))
      return reply({ url: (await stripe.billingPortal.sessions.create({ customer, return_url: `${site}#tarifs` })).url });
    if (action !== 'checkout' || !Object.hasOwn(prices, interval)) return reply({ error: 'Demande invalide.' }, 400);
    const session = await stripe.checkout.sessions.create({
      mode: 'subscription', customer, line_items: [{ price: prices[interval], quantity: 1 }],
      success_url: `${site}#tarifs`, cancel_url: `${site}#tarifs`,
    });
    return reply({ url: session.url });
  } catch (e) {
    console.error(e);
    return reply({ error: 'Service de paiement indisponible.' }, 500);
  }
});
