const express = require('express');
const router = express.Router();

const adminController = require('../controllers/adminController');

// USER MENUNGGU VERIFIKASI
router.get('/pending-users', adminController.getPendingUsers);

// TAGIHAN PENDING
router.get('/tagihan-pending', adminController.getTagihanPending);

// VERIFIKASI PEMBAYARAN
router.put('/verifikasi-pembayaran/:id', adminController.verifikasiPembayaran);

router.put('/reject-pembayaran/:id', adminController.rejectPembayaran);

module.exports = router;