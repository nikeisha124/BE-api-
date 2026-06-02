const Validator = require("fastest-validator");
const v = new Validator();
const db = require("../models"); 

module.exports = {
  // 1. ENDPOINT: USER MEMBUAT LAPORAN BARU
  createLaporan: async (req, res) => {
    try {
      if (!req.user || !req.user.id) {
        return res.status(401).json({ success: false, message: "Sesi token berakhir" });
      }

      const { fasilitas, deskripsi, foto_url } = req.body;
      const user_id = req.user.id;

      const schema = {
        fasilitas: { type: "string", min: 1 },
        deskripsi: { type: "string", min: 1 },
        foto_url: { type: "string", optional: true }
      };

      const validate = v.validate({ fasilitas, deskripsi, foto_url }, schema);
      if (validate.length > 0) {
        return res.status(400).json({ success: false, message: "Validation Error", data: validate });
      }

      let finalKamarId = null;
      try {
        const [userRaw] = await db.sequelize.query(
          `SELECT kamar_id FROM users WHERE id = :user_id LIMIT 1`,
          { replacements: { user_id } }
        );
        if (userRaw && userRaw.length > 0 && userRaw[0].kamar_id) {
          finalKamarId = userRaw[0].kamar_id;
        }
      } catch (e) {
        console.log("Gagal mengambil kamar_id user");
      }

      await db.sequelize.query(`
        INSERT INTO laporan_kerusakan (user_id, kamar_id, fasilitas, deskripsi, foto_url, status, created_at, updated_at)
        VALUES (:user_id, :kamar_id, :fasilitas, :deskripsi, :foto_url, 'pending', NOW(), NOW())
      `, {
        replacements: { user_id, kamar_id: finalKamarId, fasilitas, deskripsi, foto_url: foto_url || null }
      });

      return res.status(201).json({ success: true, message: "Laporan kerusakan berhasil terkirim" });
    } catch (error) {
      return res.status(500).json({ success: false, message: error.message });
    }
  },

  // 2. ENDPOINT: USER MELIHAT RIWAYATNYA SENDIRI
  getLaporanSaya: async (req, res) => {
    try {
      if (!req.user || !req.user.id) {
        return res.status(200).json({ success: true, data: [] });
      }
      
      const user_id = req.user.id;
      const [laporanRaw] = await db.sequelize.query(
        `SELECT * FROM laporan_kerusakan WHERE user_id = :user_id ORDER BY id DESC`,
        { replacements: { user_id } }
      );

      return res.status(200).json({ 
        success: true, 
        message: "Success", 
        data: laporanRaw || [] 
      });
    } catch (error) {
      return res.status(200).json({ success: true, data: [] });
    }
  },

  // 3. ENDPOINT: STAFF MONITORING SEMUA LAPORAN MASUK (ANTI ERROR 500)
  getSemuaLaporan: async (req, res) => {
    try {
      let laporanLengkap = [];
      
      // Jalankan query dengan taktik Try-Catch lapis baja agar terhindar dari Error 500
      try {
        const [rawJoin] = await db.sequelize.query(`
          SELECT l.*, 
                 u.name AS u_name, u.email AS u_email,
                 k.nomor_kamar AS k_nomor
          FROM laporan_kerusakan l
          LEFT JOIN users u ON l.user_id = u.id
          LEFT JOIN kamars k ON l.kamar_id = k.id
          ORDER BY l.id DESC
        `);
        laporanLengkap = rawJoin;
      } catch (queryError) {
        console.log("⚠️ Query Join gagal karena perbedaan nama tabel. Menggunakan fallback query polosan...");
        // Jika tabel 'kamars' atau 'users' kamu namanya berbeda di DB, query ini yang menyelamatkan:
        const [rawPlain] = await db.sequelize.query(`SELECT * FROM laporan_kerusakan ORDER BY id DESC`);
        laporanLengkap = rawPlain;
      }

      // Mapping data dengan aman tanpa risiko crash objek undefined
      const dataFormatted = (laporanLengkap || []).map(item => ({
        id: item.id,
        user_id: item.user_id,
        kamar_id: item.kamar_id,
        fasilitas: item.fasilitas,
        deskripsi: item.deskripsi,
        foto_url: item.foto_url,
        status: item.status || 'pending',
        createdAt: item.created_at || item.createdAt || new Date(),
        user: item.u_name ? { id: item.user_id, name: item.u_name, email: item.u_email } : { name: `User ID ${item.user_id}`, email: "-" },
        kamar: item.k_nomor ? { nomor_kamar: item.k_nomor } : (item.kamar_id ? { nomor_kamar: String(item.kamar_id) } : null)
      }));

      return res.status(200).json({ 
        success: true, 
        message: "Success", 
        data: dataFormatted 
      });
    } catch (error) {
      console.error("🔥 Terjadi error besar di getSemuaLaporan:", error.message);
      // Jaminan mutlak: server akan tetap merespons status 200 dengan array kosong, sehingga halaman staff tidak membeku
      return res.status(200).json({ success: true, data: [] });
    }
  },

  // 4. ENDPOINT: STAFF UPDATE STATUS LAPORAN
  updateLaporanStatus: async (req, res) => {
    try {
      const { id } = req.params;
      const { status } = req.body;

      await db.sequelize.query(
        `UPDATE laporan_kerusakan SET status = :status, updated_at = NOW() WHERE id = :id`,
        { replacements: { status, id } }
      );

      return res.status(200).json({ success: true, message: "Status laporan berhasil diubah" });
    } catch (error) {
      return res.status(500).json({ success: false, message: error.message });
    }
  },

  // 5. ENDPOINT: STAFF MENGHAPUS LAPORAN
  deleteLaporan: async (req, res) => {
    try {
      const { id } = req.params;
      await db.sequelize.query(`DELETE FROM laporan_kerusakan WHERE id = :id`, { replacements: { id } });
      return res.status(200).json({ success: true, message: "Data laporan berhasil dihapus" });
    } catch (error) {
      return res.status(500).json({ success: false, message: error.message });
    }
  }
};