const express = require('express');
const cors = require('cors');
const morgan = require('morgan');

const connectDB = require('../config/database');
const orderRoutes = require('../routes/orderRoutes');
const logger = require('../utils/logger');
const orderController = require('../controllers/orderController');

const app = express();

/* ==============================
   Database (Serverless-safe)
================================ */
let isDBConnected = false;

const initDB = async () => {
  if (!isDBConnected) {
    await connectDB();
    isDBConnected = true;
    logger.success('Database connected (cached)');
  }
};

app.use(async (req, res, next) => {
  try {
    if (!isDBConnected) {
      await connectDB();
      isDBConnected = true;
      console.log("DB connected");
    }
    next();
  } catch (err) {
    console.error("DB ERROR:", err);
    res.status(500).json({ error: "Database connection failed" });
  }
});

/* ==============================
   Middleware
================================ */
app.use(cors({
  origin: '*',
  credentials: false
}));

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

if (process.env.NODE_ENV === 'development') {
  app.use(morgan('dev'));
}

/* ==============================
   Routes
================================ */
app.use('/orders', orderRoutes);

// Webhooks
app.get('/webhook', orderController.verifyWebhook);
app.post('/webhook', orderController.handleWebhook);

// Health
app.get('/health', (req, res) => {
  res.status(200).json({
    success: true,
    message: 'Server running on Vercel',
    timestamp: new Date().toISOString()
  });
});

// Root
app.get('/', (req, res) => {
  res.json({
    success: true,
    message: 'Custom Jewellery Order API',
    version: '1.0.0'
  });
});

/* ==============================
   404
================================ */
app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: 'Route not found'
  });
});

/* ==============================
   Error
================================ */
app.use((err, req, res, next) => {
  logger.error(err.message);

  res.status(500).json({
    success: false,
    message: err.message || 'Internal server error'
  });
});

module.exports = app;