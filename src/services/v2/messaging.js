// v2.6 — WhatsApp / SMS sending through the provider chosen in Integrations.
// Providers: generic webhook, Twilio, MSG91 (flow), Interakt (WhatsApp templates).
import { MessagingSettings, MessageLog } from '../../models/v2/SalesPlusModels.js';

const fill = (tpl = '', vars = {}) => tpl.replace(/\{(\w+)\}/g, (_, k) => (vars[k] ?? ''));
const phone10 = (p = '') => String(p).replace(/\D/g, '').slice(-10);

export const getMessaging = async () =>
  MessagingSettings.findOneAndUpdate({ Key: 'default' }, { $setOnInsert: { Key: 'default' } }, { new: true, upsert: true }).select('+ApiKey').lean();

export const sendMessage = async ({ to, vars = {}, body, by, ref }) => {
  const s = await getMessaging();
  const text = body || fill(s.ReminderTemplate, vars);
  const num = phone10(to);
  const log = (Status, Error) => MessageLog.create({ To: num, Body: text, Provider: s.Provider, Status, Error, By: by, Ref: ref }).catch(() => {});
  if (!num || num.length !== 10) { await log('failed', 'Invalid number'); throw new Error('Invalid mobile number'); }
  if (s.Provider === 'none') { await log('skipped', 'No provider'); throw new Error('Set up WhatsApp / SMS in Integrations first'); }
  let r;
  try {
    if (s.Provider === 'webhook') {
      r = await fetch(s.WebhookUrl, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ to: `91${num}`, channel: s.Channel, text, vars }) });
    } else if (s.Provider === 'twilio') {
      const pre = s.Channel === 'whatsapp' ? 'whatsapp:' : '';
      r = await fetch(`https://api.twilio.com/2010-04-01/Accounts/${s.AccountSid}/Messages.json`, {
        method: 'POST',
        headers: { Authorization: `Basic ${Buffer.from(`${s.AccountSid}:${s.ApiKey}`).toString('base64')}`, 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({ From: `${pre}${s.Sender}`, To: `${pre}+91${num}`, Body: text }),
      });
    } else if (s.Provider === 'msg91') {
      r = await fetch('https://control.msg91.com/api/v5/flow', {
        method: 'POST', headers: { authkey: s.ApiKey, 'Content-Type': 'application/json' },
        body: JSON.stringify({ template_id: s.TemplateId, short_url: '0', recipients: [{ mobiles: `91${num}`, ...vars }] }),
      });
    } else if (s.Provider === 'interakt') {
      r = await fetch('https://api.interakt.ai/v1/public/message/', {
        method: 'POST', headers: { Authorization: `Basic ${s.ApiKey}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ countryCode: '+91', phoneNumber: num, type: 'Template', template: { name: s.TemplateId, languageCode: 'en', bodyValues: Object.values(vars).map(String) } }),
      });
    }
    if (!r.ok) throw new Error(`${s.Provider} replied ${r.status}: ${(await r.text()).slice(0, 200)}`);
    await log('sent');
    return { ok: true };
  } catch (e) {
    await log('failed', e.message);
    throw e;
  }
};
