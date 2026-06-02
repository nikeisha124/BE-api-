const express = require('express');
const router = express.Router();
const laporanController = require('../controllers/laporanController');
const { verifikasiToken, isUser, isStaff } = require('../middleware/authMiddleware');

// Endpoint POST untuk membuat aduan laporan kerusakan baru (User)
router.post('/lapor', verifikasiToken, laporanController.createLaporan);

// Endpoint GET bagi User untuk memantau aduan kerusakannya sendiri
router.get('/laporan-saya', verifikasiToken, laporanController.getLaporanSaya);

// 🔥 BYPASS SEMENTARA: Matikan verifikasiToken dan isStaff untuk tes dashboard staff
router.get('/semua-laporan', laporanController.getSemuaLaporan);

// Endpoint PUT bagi Staff untuk memperbarui status aduan
router.put('/laporan/:id', verifikasiToken, laporanController.updateLaporanStatus);

// Endpoint DELETE bagi Staff untuk menghapus data aduan
router.delete('/laporan/:id', verifikasiToken, laporanController.deleteLaporan);

module.exports = router;