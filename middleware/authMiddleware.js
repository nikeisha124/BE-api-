const jwt = require('jsonwebtoken');
const baseConfig = require('../config/base.config'); 

const verifikasiToken = (req, res, next) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) {
    console.log('❌ Akses ditolak: Token tidak ditemukan di header');
    return res.status(401).json({
      success: false,
      message: 'Akses ditolak, silakan login terlebih dahulu.'
    });
  }

  try {
    const secretKey = baseConfig.auth_secret || process.env.JWT_SECRET || 'kunci_rahasia_kost_an_123';
    const decoded = jwt.verify(token, secretKey);
    
    req.user = {
      id: decoded.id,
      email: decoded.email,
      role: decoded.role ? String(decoded.role).toLowerCase() : '' // 🔥 Paksa ke huruf kecil
    };

    console.log(`🔑 Auth Success - User ID: ${req.user.id}, Role: ${req.user.role}`);
    next();

  } catch (error) {
    console.error('❌ Token tidak valid:', error.message);
    return res.status(403).json({
      success: false,
      message: 'Sesi login Anda telah berakhir atau tidak sah. Silakan login ulang.'
    });
  }
};

const cekRole = (roles) => {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ success: false, message: 'Tidak terautentikasi' });
    }

    // Pastikan roles yang dicek semuanya berformat huruf kecil
    const lowerRoles = roles.map(r => String(r).toLowerCase());

    if (!lowerRoles.includes(req.user.role)) {
      console.log(`🚫 Akses Ditolak untuk Role: ${req.user.role}`);
      return res.status(403).json({
        success: false,
        message: 'Anda tidak memiliki hak akses untuk halaman ini.'
      });
    }

    next();
  };
};

module.exports = {
  verifikasiToken,
  cekRole,
  authMiddleware: verifikasiToken,
  // 🔥 Ditambahkan toleransi segala kemungkinan penamaan role di database kamu
  isAdmin: cekRole(['admin', 'superadmin']),
  isStaff: cekRole(['admin', 'superadmin', 'staff', 'karyawan', 'operasional']),
  isUser: cekRole(['user', 'penyewa', 'customer', 'member'])
};