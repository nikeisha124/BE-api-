// config/base.config.js
require('dotenv').config();

module.exports = {
  // Nama Aplikasi
  app_name: process.env.APP_NAME || 'Kost-An',
  
  // URL Base
  base_url: process.env.BASE_URL || 'http://localhost:8000',
  frontend_url: process.env.FRONTEND_URL || 'http://localhost:5173',
  
  // JWT Secret Key
  auth_secret: process.env.JWT_SECRET || 'kunci_rahasia_kost_an_123',
  
  // Upload folder
  upload_path: process.env.UPLOAD_PATH || 'public/uploads',
  
  // Port Server
  port: process.env.PORT || 8000,
  
  // Role yang tersedia
  roles: {
    admin: 'admin',
    staff: 'staff', 
    user: 'user'
  }
};