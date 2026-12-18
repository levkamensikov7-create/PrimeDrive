import { createHmac } from 'node:crypto';
const token = process.env.BOT_TOKEN;
if (process.env.VERCEL_ENV === 'production' && token) {
  const api = async (method, body = {}) => {
    try {
      const response = await fetch('https://api.telegram.org/bot' + token + '/' + method, {
        method:'POST', headers:{'content-type':'application/json'}, body:JSON.stringify(body), signal:AbortSignal.timeout(15000)
      });
      const data = await response.json();
      if (!response.ok || !data.ok) throw new Error();
      return data.result;
    } catch { throw new Error('Telegram setup failed at ' + method); }
  };
  const me = await api('getMe');
  if (me.username?.toLowerCase() !== 'primedrivespb_bot') throw new Error('BOT_TOKEN belongs to a different bot');
  const url = 'https://primedrive2.vercel.app/api/telegram';
  const current = await api('getWebhookInfo');
  if (current.url && current.url !== url) throw new Error('Bot has an existing webhook. Review it before replacing.');
  const secret = createHmac('sha256', token).update('primedrive2-telegram-webhook-v1').digest('hex');
  await api('setWebhook', {url,secret_token:secret,allowed_updates:['message']});
  console.log('Telegram webhook configured for @PrimeDrivespb_bot');
} else { console.log('Telegram setup skipped for this environment'); }
