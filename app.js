require('dotenv').config();
const express = require('express');
const cors = require('cors');
const path = require('path');
const { sequelize } = require('./models');
const baseConfig = require('./config/base.config'); // 🔥 PAKAI base.config.js

// Import routes
const authRoutes = require('./routes/authRoutes');
const kamarRoutes = require('./routes/kamarRoutes');
const transaksiRoutes = require('./routes/transaksiRoutes');
const laporanRoutes = require('./routes/laporanRoutes');
const userRoutes = require('./routes/userRoutes');
const adminRoutes = require('./routes/adminRoutes');


const app = express();
app.use(express.urlencoded({ extended: true }));

// Middleware wajib
app.use(cors());
app.use(express.json());

// Serve static files untuk uploads
app.use('/uploads', express.static(path.join(__dirname, 'public/uploads')));

// Daftarkan rute API
app.use('/api/auth', authRoutes);
app.use('/api/kamar', kamarRoutes);
app.use('/api/transaksi', transaksiRoutes);
app.use('/api/laporan', laporanRoutes);
app.use('/api/user', userRoutes);
app.use('/api/admin', adminRoutes);

// Error handler untuk route tidak ditemukan
app.use((req, res) => {
  res.status(404).json({ 
    success: false, 
    message: `Route ${req.originalUrl} tidak ditemukan` 
  });
});


if (process.env.NODE_ENV !== 'test') {
  try {
    const { checkTagihanJatuhTempo, checkTagihanAkanJatuhTempo } = require('./cron/tagihanCron');
    checkTagihanJatuhTempo();
    checkTagihanAkanJatuhTempo();
    console.log(' Cron jobs berhasil diinisialisasi');
  } catch (error) {
    console.log('⚠️ Cron jobs tidak aktif');
  }
}

// 🔥 PAKAI BASE CONFIG
const PORT = baseConfig.port || 8000;

app.listen(PORT, async () => {
  try {
    await sequelize.authenticate();
    console.log(` Database terhubung dengan baik`);
    console.log(` ${baseConfig.app_name} berjalan di http://localhost:${PORT}`);
    console.log(` Uploads folder: ${path.join(__dirname, 'public/uploads')}`);
  } catch (error) {
    console.error(' Database terputus:', error.message);
  }
});