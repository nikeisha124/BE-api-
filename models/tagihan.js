module.exports = (sequelize, DataTypes) => {
  const Tagihan = sequelize.define('Tagihan', {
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
      allowNull: true,
      defaultValue: null
    },
    bulan_tagihan: {
      type: DataTypes.DATEONLY,
      allowNull: false
    },
    jumlah: {
      type: DataTypes.INTEGER,
      allowNull: false
    },
    status: {
      type: DataTypes.ENUM('belum_bayar', 'pending', 'lunas', 'terlambat'),
      defaultValue: 'belum_bayar'
    },
    bukti_pembayaran: {
      type: DataTypes.STRING,
      allowNull: true
    },
    jatuh_tempo: {
      type: DataTypes.DATEONLY,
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
  
  tableName: 'tagihans',
  freezeTableName: true,
  timestamps: true
});
  // 🔥 RELASI DENGAN ALIAS YANG BENAR (huruf kecil)
  Tagihan.associate = (models) => {
    Tagihan.belongsTo(models.User, { 
      foreignKey: 'user_id', 
      as: 'user'
    });
    
    Tagihan.belongsTo(models.Kamar, { 
      foreignKey: 'kamar_id', 
      as: 'kamar'
    });
  };

  return Tagihan;
};