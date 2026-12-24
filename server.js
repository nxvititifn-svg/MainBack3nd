const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
require('dotenv').config();

const authRoutes = require('./routes/auth');
const tripRoutes = require('./routes/trips');
const aiRoutes = require('./routes/ai');
const photoRoutes = require('./routes/photos');

const app = express();
const PORT = process.env.PORT || 5000;

// Middleware
app.use(cors({
  origin: process.env.CLIENT_URL || 'http://localhost:5173',
  credentials: true,
}));
app.use(express.json());

// Simple health check route
app.get('/api/health', (req, res) => {
  res.json({ ok: true, message: 'My Georgia API is running' });
});

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/trips', tripRoutes);
app.use('/api/ai', aiRoutes);
app.use('/api/photos', photoRoutes);

// 404 handler for unknown routes
app.use((req, res) => {
  res.status(404).json({ error: 'მარშრუტი ვერ მოიძებნა (Route not found)' });
});

// Global error handler
app.use((err, req, res, next) => {
  console.error('Server error:', err);
  res.status(500).json({ error: 'სერვერის შეცდომა (Internal server error)' });
});

// Connect to MongoDB and start server
async function start() {
  if (!process.env.MONGODB_URI) {
    console.warn('Warning: MONGODB_URI is not set in .env');
  } else {
    try {
      await mongoose.connect(process.env.MONGODB_URI);
      console.log('Connected to MongoDB');
    } catch (err) {
      console.error('MongoDB connection error:', err.message);
    }
  }

  app.listen(PORT, () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

start();
