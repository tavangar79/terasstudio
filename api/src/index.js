import express from 'express';
import cookieParser from 'cookie-parser';
import { config } from './config.js';
import { connectDb } from './db.js';

const app = express();

app.use(cookieParser());
app.use(express.json({ limit: '2mb' }));

app.get('/api/health', (req, res) => res.json({ ok: true }));

// Any error thrown in a route ends up here (Express 5 also catches async errors)
app.use((err, req, res, next) => {
  console.error('❌', err);
  res.status(err.status || 500).json({ error: err.message || 'Server error' });
});

await connectDb();
app.listen(config.port, () => console.log(`🚀 API running on http://localhost:${config.port}`));
