'use strict';

module.exports = {
  async up (queryInterface, Sequelize) {
    await queryInterface.bulkInsert('kamars', [
      {
        nomor_kamar: 'A01',
        tipe_kamar: 'VIP',
        harga_bulanan: 1500000,
        status: 'tersedia',
        createdAt: new Date(),
        updatedAt: new Date()
      },
      {
        nomor_kamar: 'B01',
        tipe_kamar: 'Standard',
        harga_bulanan: 800000,
        status: 'tersedia',
        createdAt: new Date(),
        updatedAt: new Date()
      }
    ], {});
  },

  async down (queryInterface, Sequelize) {
    await queryInterface.bulkDelete('kamars', null, {});
  }
};