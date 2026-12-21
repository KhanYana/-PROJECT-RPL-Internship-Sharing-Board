const express = require('express');
const cors = require('cors');
require('dotenv').config();

const db = require('./config/db');
const authRoutes = require('./routes/authRoutes');
const jobRoutes = require('./routes/jobRoutes');
const adminJobRoutes = require('./routes/adminJobRoutes');
const publishedJobRoutes = require('./routes/publishedJobRoutes');
const bookmarkRoutes = require('./routes/bookmarkRoutes');
const { startJobExpiryScheduler } = require('./services/jobExpiryService');

const app = express();
const PORT = process.env.PORT || 5000;

const allowedOrigins = process.env.FRONTEND_ORIGIN
  ? process.env.FRONTEND_ORIGIN.split(',').map((origin) => origin.trim()).filter(Boolean)
  : [/^http:\/\/localhost:\d+$/, /^http:\/\/127\.0\.0\.1:\d+$/];

// Middleware Global
app.use(cors({
  origin: allowedOrigins,
  credentials: true,
}));
app.use(express.json());

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/admin/jobs', adminJobRoutes);
app.use('/api/jobs/published', publishedJobRoutes);
app.use('/api/bookmarks', bookmarkRoutes);
app.use('/api/jobs', jobRoutes);

// Health Check & Database Connection Test
app.get('/api/health', async (req, res) => {
  try {
    const dbTest = await db.query('SELECT NOW()');
    return res.status(200).json({
      status: 'OK',
      message: 'Server Backend Internship Sharing Board berjalan dengan baik.',
      database_time: dbTest.rows[0].now,
    });
  } catch (error) {
    return res.status(500).json({
      status: 'DEGRADED',
      message: 'Server berjalan namun koneksi ke basis data PostgreSQL mengalami masalah.',
      error: error.message,
    });
  }
});

// Jalankan Server
app.listen(PORT, () => {
  console.log(`====================================================`);
  console.log(`🚀 Server Backend aktif di: http://localhost:${PORT}`);
  console.log(`🔑 Auth Endpoint: http://localhost:${PORT}/api/auth`);
  console.log(`💼 Job Endpoint: http://localhost:${PORT}/api/jobs`);
  console.log(`====================================================`);
  startJobExpiryScheduler();
});
