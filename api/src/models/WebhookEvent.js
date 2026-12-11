import mongoose from 'mongoose';

// Every webhook from boxapi is saved here:
// 1) boxapi may send the same event again -> we skip it if eventId already exists
// 2) for debugging: we can see the exact JSON boxapi sent
const webhookEventSchema = new mongoose.Schema(
  {
    eventId: { type: String, required: true, unique: true },
    type: String, // event_type: messaging, messaging_postbacks, action.follow_status, ...
    raw: Object,
    error: String, // filled if our code crashed while handling it
  },
  { timestamps: true },
);

export const WebhookEvent = mongoose.model('WebhookEvent', webhookEventSchema);
