const express = require('express');
const router = express.Router();
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const kamarController = require('../controllers/kamarController');
const { verifikasiToken, isAdmin } = require('../middleware/authMiddleware');

// Setup folder upload untuk foto kamar
const uploadDir = path.join(__dirname, '../public/uploads/kamar');
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, uploadDir),
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, 'kamar-' + uniqueSuffix + path.extname(file.originalname));
  }
});

const upload = multer({ 
  storage, 
  limits: { fileSize: 5 * 1024 * 1024 } // Limit foto 5MB
});

// Endpoint GET untuk mengambil semua kamar (Publik)
router.get('/', kamarController.getAllKamar);

// Endpoint POST untuk membuat kamar baru (Hanya Admin)
router.post('/', verifikasiToken, isAdmin, upload.single('foto'), kamarController.createKamar);

// Endpoint PUT untuk memperbarui data kamar (Hanya Admin)
router.put('/:id', verifikasiToken, isAdmin, upload.single('foto'), kamarController.updateKamar);

// Endpoint DELETE untuk menghapus data kamar (Hanya Admin)
router.delete('/:id', verifikasiToken, isAdmin, kamarController.deleteKamar);

module.exports = router;