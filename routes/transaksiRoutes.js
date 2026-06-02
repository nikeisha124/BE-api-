const express = require('express');
const router = express.Router();
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const transaksiController = require('../controllers/transaksiController');
const { verifikasiToken } = require('../middleware/authMiddleware');

// Setup folder upload bukti transaksi sewa pertama kali
const uploadDir = path.join(__dirname, '../public/uploads');
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, uploadDir),
  filename: (req, file, cb) => {
    cb(null, 'transaksi-' + Date.now() + path.extname(file.originalname));
  }
});

const upload = multer({ 
  storage, 
  limits: { fileSize: 2 * 1024 * 1024 } // Limit 2MB
});

// Endpoint POST untuk upload bukti pembayaran awal (User)
router.post('/', verifikasiToken, upload.single('bukti_pembayaran'), transaksiController.createTransaksi);

// Endpoint GET untuk mengambil status transaksi sewa user aktif
router.get('/status-user', verifikasiToken, transaksiController.getStatusUser);

module.exports = router;