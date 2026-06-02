'use strict';
/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('kamars', {
      id: {
        allowNull: false,
        autoIncrement: true,
        primaryKey: true,
        type: Sequelize.INTEGER
      },
      nomor_kamar: {
        type: Sequelize.STRING,
        allowNull: false
      },
      tipe_kamar: {
        type: Sequelize.STRING,
        allowNull: false
      },
      harga_bulanan: {
        type: Sequelize.INTEGER,
        allowNull: false
      },
      fasilitas: {
        type: Sequelize.TEXT,
        allowNull: true
      },
      foto_url: {
        type: Sequelize.STRING,
        allowNull: true
      },
      status: {
        type: Sequelize.ENUM('tersedia', 'terisi', 'perbaikan', 'dipesan'),
        defaultValue: 'tersedia'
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
  },
  async down(queryInterface, Sequelize) {
    await queryInterface.dropTable('kamars');
  }
};