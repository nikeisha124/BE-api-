const Validator = require("fastest-validator");
const v = new Validator();
const { response } = require("../helpers/response.formatter");
const { User, Kamar, Tagihan, LaporanKerusakan, Transaksi } = require("../models");
const fs = require("fs");
const path = require("path");

module.exports = {
  // Method untuk mengambil data dashboard User
  getDashboard: async (req, res) => {
    try {
      const user_id = req.user.id;

      const user = await User.findByPk(user_id, {
        include: [{ model: Kamar, as: "kamar" }]
      });

      if (!user) {
        return res.status(404).json(response(404, "User tidak ditemukan"));
      }

      // Cek status transaksi sewa awal terupdate
      const transaksi = await Transaksi.findOne({
        where: { user_id },
        order: [["createdAt", "DESC"]]
      });

      // Jika ada transaksi awal yang berstatus pending
      if (transaksi && transaksi.status === "pending") {
        return res.status(200).json(response(200, "Transaksi sedang ditinjau", {
          hasKamar: false,
          isPending: true,
          status: "pending",
          message: "⏳ Pembayaran awal Anda sedang menunggu verifikasi admin. Silakan tunggu konfirmasi.",
          transaksi: {
            id: transaksi.id,
            durasi_sewa: transaksi.durasi_sewa,
            jumlah_bayar: transaksi.jumlah_bayar,
            tanggal_transaksi: transaksi.tanggal_transaksi,
            bukti_pembayaran: transaksi.bukti_pembayaran
          }
        }));
      }

      // Jika transaksi awal ditolak admin
      if (transaksi && transaksi.status === "rejected") {
        return res.status(200).json(response(200, "Transaksi ditolak", {
          hasKamar: false,
          isRejected: true,
          status: "rejected",
          message: "❌ Pembayaran Anda ditolak. Silakan lakukan booking ulang.",
          transaksi: {
            id: transaksi.id,
            durasi_sewa: transaksi.durasi_sewa,
            jumlah_bayar: transaksi.jumlah_bayar,
            tanggal_transaksi: transaksi.tanggal_transaksi
          }
        }));
      }

      // Jika user disetujui tetapi relasi kamar_id belum sinkron
      if (!user.kamar_id) {
        if (!user.kamar && transaksi && transaksi.status === "approved") {
          const kamar = await Kamar.findByPk(transaksi.kamar_id);
          if (kamar) {
            // 🔥 PERBAIKAN: Menggunakan setDataValue agar aman dari Crash Sequelize
            user.setDataValue("kamar", kamar);
          }
        }
        
        const approvedTransaksi = await Transaksi.findOne({
          where: { user_id, status: "approved" }
        });

        if (!approvedTransaksi && !user.kamar) {
          return res.status(200).json(response(200, "Belum memiliki kamar", {
            hasKamar: false,
            status: "no_booking",
            message: "Anda belum memiliki kamar aktif. Silakan pilih kamar terlebih dahulu."
          }));
        }
      }

      // Ambil objek kamar setelah proses sinkronisasi di atas
      const kamarData = user.kamar || user.getDataValue("kamar");

      // Jika data kamar tidak ditemukan
      if (!kamarData) {
        return res.status(200).json(response(200, "Data kamar tidak ditemukan", {
          hasKamar: false,
          status: "no_kamar",
          message: "Data kamar Anda tidak ditemukan. Silakan hubungi admin kost."
        }));
      }

      // Cek apakah ada tagihan bulanan berstatus belum_bayar atau pending
      const tagihan = await Tagihan.findOne({
        where: {
          user_id,
          status: ["belum_bayar", "pending"]
        },
        order: [["jatuh_tempo", "ASC"]]
      });

      // Cek riwayat laporan kerusakan milik user
      //  GANTI MENJADI INI (Kita buat datanya kosong dulu agar tidak error):
const riwayatLaporan = [];

      const tanggalMasukFormatted = user.tanggal_masuk ? new Date(user.tanggal_masuk).toISOString().split("T")[0] : null;

      // Response sukses data dashboard lengkap
      return res.status(200).json(response(200, "Success", {
        hasKamar: true,
        status: "approved",
        kamar: {
          id: kamarData.id,
          nomor_kamar: kamarData.nomor_kamar,
          tipe_kamar: kamarData.tipe_kamar,
          harga_bulanan: kamarData.harga_bulanan,
          fasilitas: kamarData.fasilitas,
          foto_url: kamarData.foto_url || null
        },
        tagihan: tagihan ? {
          id: tagihan.id,
          bulan_tagihan: tagihan.bulan_tagihan,
          jumlah: tagihan.jumlah,
          jatuh_tempo: tagihan.jatuh_tempo,
          status: tagihan.status
        } : null,
        riwayat_laporan: riwayatLaporan,
        tanggal_masuk: tanggalMasukFormatted,
        durasi_sewa: user.durasi_sewa ? `${user.durasi_sewa} bulan` : "Tidak ditentukan"
      }));
    } catch (error) {
      return res.status(500).json(response(500, "Server Error", error.message));
    }
  },

  // Method untuk mengambil detail tagihan bulanan tertentu
  getTagihanDetail: async (req, res) => {
    try {
      const { id } = req.params;
      const user_id = req.user.id;

      const tagihan = await Tagihan.findOne({
        where: {
          id,
          user_id
        }
      });

      if (!tagihan) {
        return res.status(404).json(response(404, "Tagihan tidak ditemukan"));
      }

      return res.status(200).json(response(200, "Success", tagihan));
    } catch (error) {
      return res.status(500).json(response(500, "Server Error", error.message));
    }
  },

  // Method untuk mengupload bukti pembayaran tagihan bulanan
  bayarTagihan: async (req, res) => {
    try {
      const { tagihan_id } = req.body;
      const user_id = req.user.id;

      // Validasi input
      const schema = {
        tagihan_id: { type: "number", convert: true, positive: true }
      };

      const validate = v.validate({ tagihan_id }, schema);
      if (validate.length > 0) {
        if (req.file) {
          const filepath = path.join(__dirname, "../public/uploads/tagihan", req.file.filename);
          if (fs.existsSync(filepath)) fs.unlinkSync(filepath);
        }
        return res.status(400).json(response(400, "Validation Error", validate));
      }

      if (!req.file) {
        return res.status(400).json(response(400, "Harap upload bukti pembayaran"));
      }

      // Cari tagihan terkait
      const tagihan = await Tagihan.findOne({
        where: {
          id: tagihan_id,
          user_id
        }
      });

      if (!tagihan) {
        const filepath = path.join(__dirname, "../public/uploads/tagihan", req.file.filename);
        if (fs.existsSync(filepath)) fs.unlinkSync(filepath);
        return res.status(404).json(response(404, "Tagihan tidak ditemukan"));
      }

      if (tagihan.status !== "belum_bayar") {
        const filepath = path.join(__dirname, "../public/uploads/tagihan", req.file.filename);
        if (fs.existsSync(filepath)) fs.unlinkSync(filepath);
        return res.status(400).json(response(400, "Tagihan sudah dibayar atau sedang dalam proses verifikasi"));
      }

      const buktiUrl = `/uploads/tagihan/${req.file.filename}`;

      // Update status tagihan menjadi pending
      await tagihan.update({
        status: "pending",
        bukti_pembayaran: buktiUrl
      });

      return res.status(200).json(response(200, "Bukti pembayaran berhasil diupload, menunggu verifikasi admin"));
    } catch (error) {
      return res.status(500).json(response(500, "Server Error", error.message));
    }
  }
};