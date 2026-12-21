import express from 'express';
import { createApiRouter } from '../server/api.js';

const app = express();
const router = createApiRouter();

// Handle both /api/... and rewritten /... paths on Vercel
app.use('/api', router);
app.use('/', router);

export default app;
