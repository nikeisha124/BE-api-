const express = require('express');
const router = express.Router();
const authController = require('../controllers/authController');

// Jalur untuk pendaftaran akun (POST ke /api/auth/register)
router.post('/register', authController.register);

// Jalur untuk masuk akun (POST ke /api/auth/login)
router.post('/login', authController.login);

module.exports = router;