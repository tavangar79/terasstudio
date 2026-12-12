// Everything that SENDS something to boxapi.ir is in this file.
// Docs: https://boxapi.ir/docs/instagram/#dm
//
// When BOXAPI_FAKE=true we don't call boxapi at all, we only print the message
// in the console. Good for testing on your own computer.

import { config } from '../config.js';

const { baseUrl, apiKey, accountId, pageUsername, fake } = config.boxapi;

// Small helper: POST JSON to boxapi and return the answer
async function post(path, body) {
  const fullBody = { account_id: accountId, ...body };

  if (fake) {
    console.log(`📤 [FAKE boxapi] ${path}\n${JSON.stringify(fullBody, null, 2)}`);
    return { fake: true };
  }

  const res = await fetch(baseUrl + path, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'X-Api-Key': apiKey },
    body: JSON.stringify(fullBody),
  });
  const text = await res.text();
  if (!res.ok) throw new Error(`boxapi ${path} failed: ${res.status} ${text}`);
  try {
    return JSON.parse(text);
  } catch {
    return text;
  }
}

// Send a simple text message
// sendText('1234567890', 'سلام')
export function sendText(userId, message) {
  return post('/service/actions/send_message', { recipient_id: userId, message });
}

// Send a text with buttons. When the user taps one, we get a postback with its payload.
// sendButtons('123', 'Follow us', [{ title: 'Followed ✅', payload: 'CHECK_FOLLOW' }])
export function sendButtons(userId, message, buttons) {
  return post('/service/actions/send_message', {
    recipient_id: userId,
    message,
    buttons: buttons.map((b) =>
      b.url ? { type: 'web_url', title: b.title, url: b.url } : { type: 'postback', title: b.title, payload: b.payload },
    ),
  });
}

// Send an image. The url must be a file uploaded with uploadImage().
export function sendImage(userId, imageUrl) {
  return post('/service/actions/send_image', { recipient_id: userId, images: [{ url: imageUrl }] });
}

// Ask boxapi "does this user follow our page?"
// The answer does NOT come back here. It comes later to our webhook (event_type: action.follow_status).
export function checkFollow(userId) {
  return post('/service/actions/follow_status', { customer_id: userId });
}

// Ask boxapi for username/name of the user. Answer also comes later to the webhook.
export function requestProfile(userId) {
  return post('/service/actions/show_profile', { sender_id: userId });
}

// Upload a PNG/JPEG (Buffer) to boxapi and return its public URL.
export async function uploadImage(buffer, filename = 'qr.png', contentType = 'image/png') {
  if (fake) {
    console.log(`📤 [FAKE boxapi] /service/uploads  (${filename}, ${buffer.length} bytes)`);
    return `https://fake.boxapi.local/uploads/${filename}`;
  }

  const form = new FormData();
  form.append('username', pageUsername);
  // `type` is the category (image | audio | video | file), not the MIME type: 'image/png' gives 422.
  form.append('type', 'image');
  form.append('file', new Blob([buffer], { type: contentType }), filename);

  const res = await fetch(baseUrl + '/service/uploads', {
    method: 'POST',
    headers: { 'X-Api-Key': apiKey },
    body: form,
  });
  const text = await res.text();
  if (!res.ok) throw new Error(`boxapi upload failed: ${res.status} ${text}`);

  // The docs don't say which field has the URL, so we search the answer for the first "https://..." string.
  const url = findUrl(JSON.parse(text));
  if (!url) throw new Error(`boxapi upload: no url in answer: ${text}`);
  return url;
}

function findUrl(value) {
  if (typeof value === 'string') return value.startsWith('http') ? value : null;
  if (value && typeof value === 'object') {
    for (const v of Object.values(value)) {
      const found = findUrl(v);
      if (found) return found;
    }
  }
  return null;
}
