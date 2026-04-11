import express from 'express';
import cors from 'cors';
import authRoutes from './routes/authRoutes.js';
import userRoutes from './routes/userRoutes.js';
import pricingRoutes from './routes/pricingRoutes.js';
import quotationRoutes from './routes/quotationRoutes.js';
import healthRoutes from './routes/healthRoutes.js';
import { errorHandler } from './middleware/errorMiddleware.js';

const app = express();

// Body parser
app.use(express.json());

// Enable CORS
const allowedOrigins = [
  "http://localhost:5173",
  "http://127.0.0.1:5173"
];

if (process.env.FRONTEND_URL) {
  allowedOrigins.push(process.env.FRONTEND_URL);
}

app.use(cors({
  origin: function (origin, callback) {
    if (!origin || allowedOrigins.indexOf(origin) !== -1) {
      callback(null, true);
    } else {
      callback(new Error('Not allowed by CORS'));
    }
  },
  credentials: true
}));

// Root health check
app.get('/', (req, res) => {
  res.json({ status: 'API is running...', version: '1.0.0' });
});

// Mount routers
app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/pricing', pricingRoutes);
app.use('/api/quotations', quotationRoutes);
app.use('/api/health', healthRoutes);

// Error Middleware
app.use(errorHandler);

export default app;
