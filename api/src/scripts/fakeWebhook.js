// Pretend to be boxapi: send a fake webhook to our API, so you can try the bot on your computer.
// Run the API with BOXAPI_FAKE=true and watch its console to see what the bot answers.
//
//   npm run fake -- text   111 yalda1          customer 111 sends "yalda1" in direct
//   npm run fake -- story  111 yalda1          same, as a story reply
//   npm run fake -- follow 111 false           boxapi answers: user 111 does NOT follow us
//   npm run fake -- follow 111 true            boxapi answers: user 111 follows us
//   npm run fake -- button 111 CHECK_FOLLOW    customer taps the "I followed" button
//   npm run fake -- text   111 "Ali Rezaei"    customer sends a name
//   npm run fake -- image  111 [imageUrl]      customer sends a receipt image
//   npm run fake -- profile 111 ali_r          boxapi answers: username of 111 is ali_r
//
// Optional env: API_URL (default http://localhost:4000)
import crypto from 'node:crypto';

const [kind, userId = '111', value] = process.argv.slice(2);
const apiUrl = process.env.API_URL || 'http://localhost:4000';
const PAGE_ID = '17841400000000000';

function messaging(message) {
  return {
    event_type: 'messaging',
    data: { sender: { id: userId }, recipient: { id: PAGE_ID }, timestamp: Date.now(), message: { mid: 'm' + Date.now(), ...message } },
  };
}

const bodies = {
  text: () => messaging({ text: value || 'yalda1' }),
  story: () => messaging({ text: value || 'yalda1', reply_to: { story: { id: '18000000000000000', url: 'https://example.com/story' } } }),
  image: () => messaging({ attachments: [{ type: 'image', payload: { url: value || 'https://placehold.co/400x600.png' } }] }),
  button: () => ({
    event_type: 'messaging_postbacks',
    data: { sender: { id: userId }, recipient: { id: PAGE_ID }, timestamp: Date.now(), postback: { title: 'button', payload: value || 'CHECK_FOLLOW' } },
  }),
  follow: () => ({
    event_type: 'action.follow_status',
    data: { request: { customer_id: userId }, success: true, result: { is_user_follow_business: value !== 'false' } },
  }),
  profile: () => ({
    event_type: 'action.show_profile',
    data: { request: { sender_id: userId }, success: true, result: { username: value || 'test_user', name: 'Test' } },
  }),
};

if (!bodies[kind]) {
  console.log('Usage: npm run fake -- <text|story|image|button|follow|profile> <userId> [value]');
  process.exit(1);
}

const body = { event_id: 'fake_' + Date.now(), account_id: 'fake', ...bodies[kind]() };
const raw = JSON.stringify(body);
const headers = { 'Content-Type': 'application/json' };

// Sign it like boxapi does, if a secret is set
const secret = process.env.BOXAPI_WEBHOOK_SECRET;
if (secret) {
  const ts = String(Math.floor(Date.now() / 1000));
  headers['X-BoxApi-Timestamp'] = ts;
  headers['X-BoxApi-Signature'] = 'sha256=' + crypto.createHmac('sha256', secret).update(`${ts}.${raw}`).digest('hex');
}

const res = await fetch(`${apiUrl}/webhook/boxapi`, { method: 'POST', headers, body: raw });
console.log(`➡️  sent "${kind}" for user ${userId} -> HTTP ${res.status}`);
