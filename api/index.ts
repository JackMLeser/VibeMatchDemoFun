import express from 'express';
import { registerRoutes } from '../server/routes';

const app = express();

app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ extended: false }));

// Register all the API routes
const server = await registerRoutes(app);

// Export the Express app for Vercel
export default app;
