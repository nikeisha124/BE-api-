const Validator = require("fastest-validator");
const v = new Validator();
const { response } = require("../helpers/response.formatter");
const { User, Kamar, Tagihan, Transaksi } = require("../models");
const fs = require("fs");
const path = require("path");

module.exports = {
  
verifikasiPembayaran: async (req, res) => {
  
    try {
      const { id } = req.params;

      // 🔥 PERBAIKAN: Ganti semua kata 'transaksiId' menjadi 'id' agar sesuai variabel di atasnya
      if (!id || id === "null" || id === "undefined") {
        return res.status(400).json(response(400, "ID transaksi tidak valid"));
      }

      // Gunakan nama model kapital 'Transaksi'
      const transaksi = await Transaksi.findByPk(id);
      if (!transaksi) {
        return res.status(404).json(response(404, "Transaksi tidak ditemukan"));
      }

      if (transaksi.status === "lunas") {
        return res.status(400).json(response(400, "Transaksi sudah diverifikasi sebelumnya"));
      }

      const user = await User.findByPk(transaksi.user_id);
      if (!user) {
        return res.status(404).json(response(404, "User tidak ditemukan"));
      }

      const kamar = await Kamar.findByPk(transaksi.kamar_id);
      if (!kamar) {
        return res.status(404).json(response(404, "Kamar tidak ditemukan"));
      }

      if (kamar.status !== "tersedia" && kamar.status !== "dipesan") {
        return res.status(400).json(response(400, "Kamar sudah tidak tersedia"));
      }

      // 1. UPDATE STATUS KAMAR menjadi 'terisi'
      await kamar.update({ status: "terisi" });

      // 2. UPDATE DATA USER MENJADI AKTIF
      const tanggalMasuk = new Date(transaksi.tanggal_transaksi || transaksi.createdAt);
      const hariMasuk = tanggalMasuk.getDate();
      const durasiSewa = transaksi.durasi_sewa;

      await user.update({
        status: "aktif",
        kamar_id: transaksi.kamar_id,
        tanggal_masuk: tanggalMasuk,
        durasi_sewa: durasiSewa
      });

      // 3. UPDATE STATUS TRANSAKSI UTAMA MENJADI APPROVED
      await transaksi.update({ status: "approved" });

      // 4. BERSIHKAN DAN BUAT TAGIHAN SECARA SPESIFIK UNTUK USER INI
      await Tagihan.destroy({ where: { user_id: user.id } });

      // Tagihan bulan pertama langsung diset "lunas" karena uangnya sudah diverifikasi dari transaksi awal ini
      await Tagihan.create({
        user_id: user.id,
        kamar_id: transaksi.kamar_id,
        bulan_tagihan: tanggalMasuk,
        jumlah: kamar.harga_bulanan,
        status: "lunas", // Bulan pertama otomatis lunas dari uang booking awal
        jatuh_tempo: tanggalMasuk
      });

      // Sisa bulan berikutnya dalam durasi sewa di-generate sebagai "belum_bayar"
      for (let i = 1; i < durasiSewa; i++) {
        const bulanTagihan = new Date(tanggalMasuk);
        bulanTagihan.setMonth(bulanTagihan.getMonth() + i);

        const jatuhTempo = new Date(bulanTagihan);
        jatuhTempo.setDate(hariMasuk - 1);

        await Tagihan.create({
          user_id: user.id,
          kamar_id: transaksi.kamar_id,
          bulan_tagihan: bulanTagihan,
          jumlah: kamar.harga_bulanan,
          status: "belum_bayar",
          jatuh_tempo: jatuhTempo
        });
      }

      return res.status(200).json(response(200, "Pembayaran sewa awal berhasil diverifikasi, user aktif, dan tagihan terjadwal"));
    } catch (error) {
      return res.status(500).json(response(500, "Server Error", error.message));
    }
  },
rejectPembayaran: async (req, res) => {
  try {
    const { id } = req.params;

    if (!id || id === "null" || id === "undefined") {
      return res.status(400).json(
        response(400, "ID transaksi tidak valid")
      );
    }

    const transaksi = await Transaksi.findByPk(id);

    if (!transaksi) {
      return res.status(404).json(
        response(404, "Transaksi tidak ditemukan")
      );
    }

    if (transaksi.status !== "pending") {
      return res.status(400).json(
        response(400, "Transaksi tidak dapat ditolak")
      );
    }

    const fotoUrl = transaksi.getDataValue("bukti_pembayaran");

    if (fotoUrl) {
      try {
        const filename = path.basename(fotoUrl);

        const filepath = path.join(
          __dirname,
          "../public/uploads/pembayaran",
          filename
        );

        if (fs.existsSync(filepath)) {
          fs.unlinkSync(filepath);
        }
      } catch (err) {
        console.error("Gagal menghapus bukti pembayaran:", err);
      }
    }

    await transaksi.update({
      status: "rejected",
      bukti_pembayaran: null
    });

    return res.status(200).json(
      response(
        200,
        "Pembayaran berhasil ditolak. User dapat mengunggah ulang bukti pembayaran."
      )
    );
  } catch (error) {
    return res.status(500).json(
      response(500, "Server Error", error.message)
    );
  }
},
  // Method untuk mengambil daftar transaksi booking pending
  getPendingUsers: async (req, res) => {
    try {
      const transaksiPending = await Transaksi.findAll({
        where: { status: "pending" },
        include: [
          { model: User, as: "user", attributes: ["id", "nama", "email"] },
          { model: Kamar, as: "kamar", attributes: ["id", "nomor_kamar", "tipe_kamar", "harga_bulanan"] }
        ],
        order: [["createdAt", "DESC"]]
      });

      const result = transaksiPending.map(t => ({
        id: t.id,
        user_id: t.user?.id,
        nama: t.user?.nama || "Tidak diketahui",
        email: t.user?.email || "-",
        createdAt: t.createdAt,
        transaksi_id: t.id,
        kamar_id: t.kamar_id,
        nomor_kamar: t.kamar?.nomor_kamar || "-",
        tipe_kamar: t.kamar?.tipe_kamar || "-",
        harga_kamar: t.kamar?.harga_bulanan || 0,
        durasi_sewa: t.durasi_sewa,
        jumlah_bayar: t.jumlah_bayar,
        bukti_pembayaran: t.bukti_pembayaran,
        tanggal_transaksi: t.tanggal_transaksi
      }));

      return res.status(200).json(response(200, "Success", result));
    } catch (error) {
      return res.status(500).json(response(500, "Server Error", error.message));
    }
  },

  // Method untuk mengambil daftar penyewa kost yang aktif
  getActiveUsers: async (req, res) => {
    try {
      const users = await User.findAll({
        where: { status: "aktif", role: "user" },
        include: [{ model: Kamar, as: "kamar" }]
      });
      return res.status(200).json(response(200, "Success", users));
    } catch (error) {
      return res.status(500).json(response(500, "Server Error", error.message));
    }
  },

  // Method untuk membuat tagihan sewa bulanan manual bagi User tertentu
  tagihUser: async (req, res) => {
    try {
      const { userId } = req.params;
      const { bulan, tahun } = req.body;

      const schema = {
        bulan: { type: "number", convert: true, min: 1, max: 12 },
        tahun: { type: "number", convert: true, min: 2020 }
      };

      const validate = v.validate({ bulan, tahun }, schema);
      if (validate.length > 0) {
        return res.status(400).json(response(400, "Validation Error", validate));
      }

      const user = await User.findByPk(userId);
      if (!user) {
        return res.status(404).json(response(404, "User tidak ditemukan"));
      }

      const kamar = await Kamar.findByPk(user.kamar_id);
      if (!kamar) {
        return res.status(404).json(response(404, "Kamar aktif milik user tidak ditemukan"));
      }

      const bulanTagihan = new Date(tahun, bulan - 1, 1);
      const jatuhTempo = new Date(tahun, bulan - 1, 20);

      const existingTagihan = await Tagihan.findOne({
        where: { user_id: user.id, bulan_tagihan: bulanTagihan }
      });

      if (existingTagihan) {
        return res.status(400).json(response(400, "Tagihan untuk bulan ini sudah ada"));
      }

      const tagihan = await Tagihan.create({
        user_id: user.id,
        kamar_id: user.kamar_id,
        bulan_tagihan: bulanTagihan,
        jumlah: kamar.harga_bulanan,
        status: "belum_bayar",
        jatuh_tempo: jatuhTempo
      });

      return res.status(201).json(response(201, "Tagihan berhasil dibuat", tagihan));
    } catch (error) {
      return res.status(500).json(response(500, "Server Error", error.message));
    }
  },

  // Method untuk mengambil daftar semua tagihan pending (menunggu persetujuan transfer)
  getTagihanPending: async (req, res) => {
    try {
      const tagihan = await Tagihan.findAll({
        where: { status: "pending" },
        include: [
          { model: User, as: "user", attributes: ["id", "nama", "email"] },
          { model: Kamar, as: "kamar", attributes: ["id", "nomor_kamar"] }
        ],
        order: [["createdAt", "DESC"]]
      });
      return res.status(200).json(response(200, "Success", tagihan));
    } catch (error) {
      return res.status(500).json(response(500, "Server Error", error.message));
    }
  },

  
  verifikasiTagihan: async (req, res) => {
    try {
      const { id } = req.params;
      const { action } = req.body;

      const schema = {
        action: { type: "enum", values: ["approve", "reject"] }
      };

      const validate = v.validate({ action }, schema);
      if (validate.length > 0) {
        return res.status(400).json(response(400, "Validation Error", validate));
      }

      const tagihan = await Tagihan.findByPk(id);
      if (!tagihan) {
        return res.status(404).json(response(404, "Tagihan tidak ditemukan"));
      }

      if (tagihan.status !== "pending") {
        return res.status(400).json(response(400, "Tagihan harus berstatus pending terlebih dahulu"));
      }

      if (action === "approve") {
        await tagihan.update({ status: "lunas" });

        const user = await User.findByPk(tagihan.user_id);
        // Proteksi jika kamar_id bernilai null di tabel user agar tidak memicu error 500
        const kamarIdAktif = tagihan.kamar_id || user?.kamar_id;
        const kamar = await Kamar.findByPk(kamarIdAktif);

        const hargaKamar = kamar ? kamar.harga_bulanan : tagihan.jumlah;

        const nextBulanTagihan = new Date(tagihan.bulan_tagihan);
        nextBulanTagihan.setMonth(nextBulanTagihan.getMonth() + 1);

        const nextJatuhTempo = new Date(tagihan.jatuh_tempo);
        nextJatuhTempo.setMonth(nextJatuhTempo.getMonth() + 1);

        await Tagihan.create({
          user_id: tagihan.user_id,
          kamar_id: kamarIdAktif,
          bulan_tagihan: nextBulanTagihan,
          jumlah: hargaKamar,
          status: "belum_bayar",
          jatuh_tempo: nextJatuhTempo
        });

        return res.status(200).json(response(200, "Tagihan disetujui menjadi LUNAS. Tagihan bulan depan telah dibuat otomatis."));
      }

      if (action === "reject") {
        const fotoUrl = tagihan.getDataValue("bukti_pembayaran");
        if (fotoUrl) {
          const filename = path.basename(fotoUrl);
          const filepath = path.join(__dirname, "../public/uploads/tagihan", filename);
          if (fs.existsSync(filepath)) fs.unlinkSync(filepath);
        }

        await tagihan.update({
          status: "belum_bayar",
          bukti_pembayaran: null
        });

        return res.status(200).json(response(200, "Tagihan ditolak, status dikembalikan ke BELUM BAYAR"));
      }
    } catch (error) {
      return res.status(500).json(response(500, "Server Error", error.message));
    }
  }
};