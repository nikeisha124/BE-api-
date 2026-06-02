'use strict';
const { Model } = require('sequelize');

module.exports = (sequelize, DataTypes) => {
  class Transaksi extends Model {
    static associate(models) {
      Transaksi.belongsTo(models.User, { foreignKey: 'user_id', as: 'user' });
      Transaksi.belongsTo(models.Kamar, { foreignKey: 'kamar_id', as: 'kamar' });
    }
  }
  
  Transaksi.init({
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true
    },
    user_id: {
      type: DataTypes.INTEGER,
      allowNull: false
    },
    kamar_id: {
      type: DataTypes.INTEGER,
      allowNull: false
    },
    bukti_pembayaran: {
      type: DataTypes.STRING,
      allowNull: true
    },
    status: {
  type: DataTypes.ENUM('pending', 'lunas', 'ditolak')
},
    jumlah_bayar: {
  type: DataTypes.INTEGER
},

durasi_sewa: {
  type: DataTypes.INTEGER,
  allowNull: false
},
    tanggal_transaksi: {
      type: DataTypes.DATE,
      defaultValue: DataTypes.NOW,
      allowNull: false
    },
    createdAt: {
      type: DataTypes.DATE,
      allowNull: false
    },
    updatedAt: {
      type: DataTypes.DATE,
      allowNull: false
    }
  }, {
    sequelize,
    modelName: 'Transaksi',
    tableName: 'Transaksis',
    timestamps: true
  });
  
  return Transaksi;
};