'use strict';

module.exports = {
  up: async (queryInterface, Sequelize) => {
    // Cek apakah data sudah ada sebelum insert
    const existingUsers = await queryInterface.sequelize.query(
      `SELECT email FROM Users WHERE email IN ('admin@kost.com', 'superadmin@kost.com', 'staff@kost.com', 'teknisi@kost.com')`,
      { type: queryInterface.sequelize.QueryTypes.SELECT }
    );

    const existingEmails = existingUsers.map(u => u.email);
    const bcrypt = require('bcrypt');
    const usersToInsert = [];

    // Admin Utama
    if (!existingEmails.includes('admin@kost.com')) {
      usersToInsert.push({
        nama: 'Admin Utama',
        email: 'admin@kost.com',
        password: await bcrypt.hash('admin123', 10),
        role: 'admin',
        status: 'aktif',
        createdAt: new Date(),
        updatedAt: new Date()
      });
    }

    // Super Admin
    if (!existingEmails.includes('superadmin@kost.com')) {
      usersToInsert.push({
        nama: 'Super Admin',
        email: 'superadmin@kost.com',
         password: await bcrypt.hash('superadmin123', 10),
        role: 'admin',
        status: 'aktif',
        createdAt: new Date(),
        updatedAt: new Date()
      });
    }

    
    if (!existingEmails.includes('staff@kost.com')) {
      usersToInsert.push({
        nama: 'Staff Operasional',
        email: 'staff@kost.com',
         password: await bcrypt.hash('staff123', 10),
        role: 'staff',
        status: 'aktif',
        createdAt: new Date(),
        updatedAt: new Date()
      });
    }

    

    if (usersToInsert.length > 0) {
      await queryInterface.bulkInsert('Users', usersToInsert);
      console.log(` Berhasil menambahkan ${usersToInsert.length} user baru`);
    } else {
      console.log('⚠️ Tidak ada user baru yang ditambahkan (sudah ada)');
    }

    return Promise.resolve();
  },

  down: async (queryInterface, Sequelize) => {
    // Hanya hapus user dengan email tertentu
    await queryInterface.bulkDelete('Users', {
      email: ['admin@kost.com', 'superadmin@kost.com', 'staff@kost.com', 'teknisi@kost.com']
    });
    return Promise.resolve();
  }
};