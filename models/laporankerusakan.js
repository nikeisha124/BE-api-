module.exports = (sequelize, DataTypes) => {
  const LaporanKerusakan = sequelize.define('LaporanKerusakan', {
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
    fasilitas: {
      type: DataTypes.STRING(100),
      allowNull: false
    },
    deskripsi: {
      type: DataTypes.TEXT,
      allowNull: false
    },
    foto_url: {
      type: DataTypes.STRING,
      allowNull: true
    },
    status: {
      type: DataTypes.ENUM('pending', 'proses', 'selesai', 'ditolak'),
      defaultValue: 'pending'
    }
  }, {
    tableName: 'laporan_kerusakan', 
    // 🔥 SAKLAR DIMATIKAN: Memaksa Sequelize berhenti total menyisipkan kolom waktu otomatis
    timestamps: false,               
    underscored: true               
  });

  LaporanKerusakan.associate = (models) => {
    // Relasi dibiarkan kosong agar tidak memicu error include ganda
  };

  return LaporanKerusakan;
};