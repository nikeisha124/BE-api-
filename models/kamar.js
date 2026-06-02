'use strict';
const { Model } = require('sequelize');

module.exports = (sequelize, DataTypes) => {
  class Kamar extends Model {
    static associate(models) {
      Kamar.hasMany(models.Transaksi, { foreignKey: 'kamar_id' });
      Kamar.hasMany(models.LaporanKerusakan, { foreignKey: 'kamar_id' });
      Kamar.hasMany(models.User, { foreignKey: 'kamar_id' });
    }
  }
  
  Kamar.init({
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true
    },
    nomor_kamar: {
      type: DataTypes.STRING,
      allowNull: false,
      unique: true
    },
    tipe_kamar: {
      type: DataTypes.STRING,
      allowNull: false
    },
    harga_bulanan: {
      type: DataTypes.INTEGER,
      allowNull: false
    },
    status: {
      type: DataTypes.ENUM('tersedia', 'dipesan', 'terisi', 'perbaikan'),
      defaultValue: 'tersedia'
    },
    fasilitas: {
      type: DataTypes.TEXT,
      allowNull: true
    },
    foto_url: {
      type: DataTypes.STRING,
      allowNull: true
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
    modelName: 'Kamar',
    tableName: 'kamars',
    timestamps: true
  });
  
  return Kamar;
};