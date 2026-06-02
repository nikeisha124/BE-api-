'use strict';
const { Model } = require('sequelize');

module.exports = (sequelize, DataTypes) => {
  class User extends Model {
    static associate(models) {
      // Relasi ke Transaksi
      this.hasMany(models.Transaksi, { foreignKey: 'user_id', as: 'transaksis' });
      
      // Relasi ke Laporan Kerusakan
      this.hasMany(models.LaporanKerusakan, { foreignKey: 'user_id', as: 'laporans' });
      
      // Relasi ke Tagihan
      this.hasMany(models.Tagihan, { foreignKey: 'user_id', as: 'tagihans' });
      
      // Relasi ke Kamar (User punya 1 kamar yang sedang disewa)
      this.belongsTo(models.Kamar, { foreignKey: 'kamar_id', as: 'kamar' });
    }
  }
  
  User.init({
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true
    },
    nama: {
      type: DataTypes.STRING,
      allowNull: false
    },
    email: {
      type: DataTypes.STRING,
      allowNull: false,
      unique: true
    },
    password: {
      type: DataTypes.STRING,
      allowNull: false
    },
    role: {
      type: DataTypes.ENUM('admin', 'staff', 'user'),
      allowNull: false,
      defaultValue: 'user'
    },
    no_hp: {
      type: DataTypes.STRING,
      allowNull: true
    },
    status: {
      type: DataTypes.ENUM('pending', 'aktif', 'nonaktif'),
      defaultValue: 'pending'
    },
    kamar_id: {
      type: DataTypes.INTEGER,
      allowNull: true,
      references: {
        model: 'kamars',
        key: 'id'
      }
    },
    tanggal_masuk: {
      type: DataTypes.DATEONLY,
      allowNull: true
    },
    durasi_sewa: {
      type: DataTypes.INTEGER,
      allowNull: true,
      comment: 'Durasi sewa dalam bulan'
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
    modelName: 'User',
    tableName: 'Users',
    timestamps: true
  });
  
  return User;
};