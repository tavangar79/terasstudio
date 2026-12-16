// All settings that come from environment variables live here.
// Other files import `config` instead of reading process.env directly.

export const config = {
  port: Number(process.env.PORT || 4000),
  mongoUrl: process.env.MONGO_URL || 'mongodb://localhost:27017/yalda',
  jwtSecret: process.env.JWT_SECRET || 'dev-secret',
  publicUrl: (process.env.PUBLIC_URL || 'http://localhost:8080').replace(/\/$/, ''),
  // Receipt images are saved in this folder (in Docker it's a volume, so files survive restarts)
  // Receipt images. In production this folder MUST be a persistent disk (Hamravesh: disk at /app/uploads),
  // otherwise every deploy deletes all receipts.
  uploadDir: process.env.UPLOAD_DIR || './uploads',

  boxapi: {
    baseUrl: (process.env.BOXAPI_BASE_URL || 'https://api.sendbox.chat/api/v1').replace(/\/$/, ''),
    apiKey: process.env.BOXAPI_API_KEY || '',
    accountId: process.env.BOXAPI_ACCOUNT_ID || '',
    pageUsername: process.env.BOXAPI_PAGE_USERNAME || '',
    webhookSecret: process.env.BOXAPI_WEBHOOK_SECRET || '',
    fake: process.env.BOXAPI_FAKE === 'true',
  },
};
