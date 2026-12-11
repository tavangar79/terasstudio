import express from 'express';
import cookieParser from 'cookie-parser';
import { config } from './config.js';
import { connectDb } from './db.js';
import { startJobs } from './jobs/expireHolds.js';
import webhookRoutes from './routes/webhook.js';
import authRoutes from './routes/auth.js';
import reservationRoutes from './routes/reservations.js';
import nightRoutes from './routes/nights.js';
import settingsRoutes from './routes/settings.js';
import userRoutes from './routes/users.js';
import statsRoutes from './routes/stats.js';
import fileRoutes from './routes/files.js';
import checkinRoutes from './routes/checkin.js';

const app = express();

app.use(cookieParser());
// Keep the raw body too: we need it to check the boxapi webhook signature
app.use(express.json({ limit: '2mb', verify: (req, res, buf) => (req.rawBody = buf) }));

app.get('/api/health', (req, res) => res.json({ ok: true }));
app.use(webhookRoutes); //     /webhook/boxapi
app.use(authRoutes); //        /api/auth/...
app.use(reservationRoutes); // /api/reservations/...
app.use(nightRoutes); //       /api/nights/...
app.use(settingsRoutes); //    /api/settings
app.use(userRoutes); //        /api/users/...
app.use(statsRoutes); //       /api/stats
app.use(fileRoutes); //        /api/files/:name
app.use(checkinRoutes); //     /api/tickets/... and /api/door/...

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
