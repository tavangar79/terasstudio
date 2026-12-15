// Turns the webhook JSON from boxapi into one simple object, so the bot code
// doesn't need to know boxapi's JSON shape.
//
// parseWebhook(body) returns:
//   { kind: 'text',    senderId, text, isStoryReply }
//   { kind: 'image',   senderId, imageUrl }
//   { kind: 'button',  senderId, payload }            user tapped a button
//   { kind: 'profile', senderId, username }           answer of requestProfile()
//   { kind: 'ignore' }                                 anything else (echo of our own messages, comments, ...)
//
// ⚠️ Some shapes are NOT documented by boxapi (button click).
// We try several field names. If something doesn't work in the real test, look at the
// raw JSON in the "webhookevents" collection and fix ONLY this file.

export function parseWebhook(body) {
  const type = body?.event_type;
  const data = body?.data || {};

  if (type === 'action.show_profile') {
    return {
      kind: 'profile',
      senderId: String(data.request?.sender_id || ''),
      username: data.result?.username || '',
    };
  }

  if (type !== 'messaging' && type !== 'messaging_postbacks') return { kind: 'ignore' };

  // boxapi sends `data` in 2 shapes: with a "messaging" array or without it
  const item = Array.isArray(data.messaging) ? data.messaging[0] : data;
  if (!item) return { kind: 'ignore' };

  const senderId = String(item.sender?.id || '');
  const message = item.message || {};

  // Messages that WE sent come back as "echo". Ignore them.
  if (message.is_echo) return { kind: 'ignore' };

  // Button click (postback) or quick reply
  const payload = item.postback?.payload || message.quick_reply?.payload || item.payload;
  if (payload) return { kind: 'button', senderId, payload };

  // Image
  const image = (message.attachments || []).find((a) => a.type === 'image');
  if (image?.payload?.url) return { kind: 'image', senderId, imageUrl: image.payload.url };

  // Text (normal DM or story reply)
  if (typeof message.text === 'string') {
    return { kind: 'text', senderId, text: message.text, isStoryReply: Boolean(message.reply_to?.story) };
  }

  // Other attachments (voice, video, shared post...) -> treat as "not text, not image"
  if (message.attachments?.length) return { kind: 'other', senderId };

  return { kind: 'ignore' };
}

