'use strict';
/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('Transaksis', {
      id: {
        allowNull: false,
        autoIncrement: true,
        primaryKey: true,
        type: Sequelize.INTEGER
      },
      user_id: { // 🔥 Diubah ke snake_case sesuai Model & Controller-mu
        type: Sequelize.INTEGER,
        allowNull: false
      },
      kamar_id: { // 🔥 Diubah ke snake_case sesuai Model & Controller-mu
        type: Sequelize.INTEGER,
        allowNull: false
      },
      bukti_pembayaran: {
        type: Sequelize.STRING,
        allowNull: true
      },
      status: {
        type: Sequelize.ENUM('pending', 'approved', 'rejected', 'active'),
        defaultValue: 'pending'
      },
      durasi_sewa: { // 🔥 Sinkron dengan key 'durasi_sewa' di controller
        type: Sequelize.INTEGER,
        allowNull: false
      },
      jumlah_bayar: {
        type: Sequelize.INTEGER,
        allowNull: false
      },
      tanggal_transaksi: {
        type: Sequelize.DATE,
        allowNull: false
      },
      createdAt: {
        allowNull: false,
        type: Sequelize.DATE
      },
      updatedAt: {
        allowNull: false,
        type: Sequelize.DATE
      }
    });

    // =========================================================================
    // 🔥 MENAMBAHKAN FOREIGN KEY SAKTI (MENGIKUTI CONTOH NOTION GURU)
    // =========================================================================
    
    // 1. Hubungkan user_id di tabel Transaksis ke id di tabel Users
    await queryInterface.addConstraint('Transaksis', {
      fields: ['user_id'],
      type: 'foreign key',
      name: 'fk_transaksis_user_id',
      references: {
        table: 'Users',
        field: 'id'
      },
      onDelete: 'CASCADE',
      onUpdate: 'CASCADE'
    });

    // 2. Hubungkan kamar_id di tabel Transaksis ke id di tabel Kamars (pastikan nama tabel kamarmu benar, misal 'kamars' atau 'Kamars')
    await queryInterface.addConstraint('Transaksis', {
      fields: ['kamar_id'],
      type: 'foreign key',
      name: 'fk_transaksis_kamar_id',
      references: {
        table: 'kamars', 
        field: 'id'
      },
      onDelete: 'CASCADE',
      onUpdate: 'CASCADE'
    });
  },

  async down(queryInterface, Sequelize) {
    // Hapus tabel secara total saat di-rollback
    await queryInterface.dropTable('Transaksis');
  }
};