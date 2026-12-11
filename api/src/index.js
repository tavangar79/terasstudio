import express from 'express';
import cookieParser from 'cookie-parser';
import { config } from './config.js';
import { connectDb } from './db.js';
import webhookRoutes from './routes/webhook.js';
import { startJobs } from './jobs/expireHolds.js';

const app = express();

app.use(cookieParser());
// Keep the raw body too: we need it to check the boxapi webhook signature
app.use(express.json({ limit: '2mb', verify: (req, res, buf) => (req.rawBody = buf) }));

app.get('/api/health', (req, res) => res.json({ ok: true }));
app.use(webhookRoutes);

// Any error thrown in a route ends up here (Express 5 also catches async errors)
app.use((err, req, res, next) => {
  console.error('❌', err);
  res.status(err.status || 500).json({ error: err.message || 'Server error' });
});

await connectDb();
startJobs();
app.listen(config.port, () => {
  console.log(`🚀 API running on http://localhost:${config.port}`);
  if (config.boxapi.fake) console.log('🧪 BOXAPI_FAKE=true: messages are printed, not sent to Instagram');
});
