'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('tagihans', {
      id: {
        allowNull: false,
        autoIncrement: true,
        primaryKey: true,
        type: Sequelize.INTEGER
      },
      user_id: {
        type: Sequelize.INTEGER
      },
      kamar_id: {
        type: Sequelize.INTEGER
      },
      bulan_tagihan: {
        type: Sequelize.DATE
      },
      jumlah: {
        type: Sequelize.INTEGER
      },
      status: {
        type: Sequelize.STRING
      },
      bukti_pembayaran: {
        type: Sequelize.STRING
      },
      jatuh_tempo: {
        type: Sequelize.DATE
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
    await queryInterface.dropTable('tagihans');
  }
};