const express = require('express');
const router = express.Router();
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const userController = require('../controllers/userController');
const { verifikasiToken, isUser } = require('../middleware/authMiddleware');

// Setup folder upload untuk bukti transfer tagihan bulanan
const uploadDirTagihan = path.join(__dirname, '../public/uploads/tagihan');
if (!fs.existsSync(uploadDirTagihan)) {
  fs.mkdirSync(uploadDirTagihan, { recursive: true });
}

const storageTagihan = multer.diskStorage({
  destination: (req, file, cb) => cb(null, uploadDirTagihan),
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, 'tagihan-' + uniqueSuffix + path.extname(file.originalname));
  }
});

const uploadTagihan = multer({ 
  storage: storageTagihan, 
  limits: { fileSize: 2 * 1024 * 1024 } // Limit 2MB
});

// Endpoint GET untuk dashboard User
router.get('/dashboard', verifikasiToken, isUser, userController.getDashboard);

// Endpoint GET untuk detail tagihan bulanan
router.get('/tagihan/:id', verifikasiToken, isUser, userController.getTagihanDetail);

// Endpoint POST untuk membayar tagihan bulanan (upload bukti transfer)
router.post('/tagihan/bayar', verifikasiToken, isUser, uploadTagihan.single('bukti_pembayaran'), userController.bayarTagihan);

module.exports = router;