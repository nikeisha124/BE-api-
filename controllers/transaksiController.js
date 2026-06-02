const Validator = require("fastest-validator");
const v = new Validator();
const { response } = require("../helpers/response.formatter");
const { Transaksi, Kamar, User } = require("../models");
const fs = require("fs");
const path = require("path");

module.exports = {
  // Method untuk membuat transaksi booking baru (User mengirim bukti transfer awal)
  createTransaksi: async (req, res) => {
    try {
      const { kamar_id, durasi_sewa, total_bayar } = req.body;
      const user_id = req.user.id;

      // Validasi input
      const schema = {
        kamar_id: { type: "number", convert: true, positive: true },
        durasi_sewa: { type: "number", convert: true, positive: true, optional: true },
        total_bayar: { type: "number", convert: true, positive: true }
      };

      const dataToValidate = {
        kamar_id,
        durasi_sewa,
        total_bayar
      };

      const validate = v.validate(dataToValidate, schema);
      if (validate.length > 0) {
        if (req.file) {
          const filepath = path.join(__dirname, "../public/uploads", req.file.filename);
          if (fs.existsSync(filepath)) fs.unlinkSync(filepath);
        }
        return res.status(400).json(response(400, "Validation Error", validate));
      }

      if (!req.file) {
        return res.status(400).json(response(400, "Bukti pembayaran wajib diupload"));
      }

      // Cek apakah user sudah memiliki transaksi aktif (pending/approved)
      const existingTransaksi = await Transaksi.findOne({
        where: {
          user_id,
          status: ["pending", "approved"]
        }
      });

      if (existingTransaksi) {
        const filepath = path.join(__dirname, "../public/uploads", req.file.filename);
        if (fs.existsSync(filepath)) fs.unlinkSync(filepath);
        return res.status(400).json(response(400, "Anda sudah memiliki transaksi aktif. Silakan tunggu konfirmasi admin."));
      }

      // Cek ketersediaan kamar
      const kamar = await Kamar.findByPk(kamar_id);
      if (!kamar) {
        const filepath = path.join(__dirname, "../public/uploads", req.file.filename);
        if (fs.existsSync(filepath)) fs.unlinkSync(filepath);
        return res.status(400).json(response(400, "Kamar tidak ditemukan"));
      }

      if (kamar.status !== "tersedia") {
        const filepath = path.join(__dirname, "../public/uploads", req.file.filename);
        if (fs.existsSync(filepath)) fs.unlinkSync(filepath);
        return res.status(400).json(response(400, "Kamar sudah tidak tersedia"));
      }

      // Simpan file bukti transfer
      const buktiPath = `/uploads/${req.file.filename}`;

      // Buat data transaksi baru dengan status pending
      const transaksi = await Transaksi.create({
        user_id,
        kamar_id,
        bukti_pembayaran: buktiPath,
        durasi_sewa: parseInt(durasi_sewa) || 1,
        jumlah_bayar: parseInt(total_bayar),
        status: "pending",
        tanggal_transaksi: new Date()
      });

      // Update status kamar menjadi dipesan
      await kamar.update({ status: "dipesan" });

      // Update status user menjadi pending
      await User.update({ status: "pending" }, { where: { id: user_id } });

      return res.status(201).json(response(201, "Bukti pembayaran terkirim, menunggu verifikasi admin", transaksi));
    } catch (error) {
      return res.status(500).json(response(500, "Server Error", error.message));
    }
  },

  // Method untuk mengambil status transaksi user untuk dashboard
  getStatusUser: async (req, res) => {
    try {
      const transaksi = await Transaksi.findOne({
        where: { user_id: req.user.id },
       order: [["tanggal_transaksi", "DESC"]],
        include: [
          {
            model: Kamar,
            as: "kamar",
            attributes: ["id", "nomor_kamar", "harga_bulanan", "tipe_kamar", "foto_url"]
          }
        ]
      });

      if (!transaksi) {
        return res.status(200).json(response(200, "Belum ada transaksi sewa", {
          status: "belum_bayar",
          message: "Anda belum melakukan pembayaran sewa kamar."
        }));
      }

      let message = "";
      let canAccessDashboard = false;

      if (transaksi.status === "pending") {
        message = "⏳ Pembayaran Anda sedang menunggu verifikasi admin. Mohon tunggu konfirmasi.";
        canAccessDashboard = false;
      } else if (transaksi.status === "approved" || transaksi.status === "active") {
        message = " Pembayaran Anda sudah diverifikasi! Selamat menempati kost.";
        canAccessDashboard = true;
      } else if (transaksi.status === "rejected") {
        message = "❌ Pembayaran Anda ditolak. Silakan lakukan transaksi ulang.";
        canAccessDashboard = false;
      }

      return res.status(200).json(response(200, "Success", {
        status: transaksi.status,
        message,
        canAccessDashboard,
        data: {
          transaksiId: transaksi.id,
          kamar: transaksi.kamar,
          durasi_sewa: transaksi.durasi_sewa,
          jumlah_bayar: transaksi.jumlah_bayar,
          tanggal_transaksi: transaksi.tanggal_transaksi,
          bukti_pembayaran: transaksi.bukti_pembayaran
        }
      }));
    } catch (error) {
      return res.status(500).json(response(500, "Server Error", error.message));
    }
  },

  // Method untuk cek status pembayaran sederhana
  checkPaymentStatus: async (req, res) => {
    try {
      const transaksi = await Transaksi.findOne({
        where: { user_id: req.user.id },
   order: [["tanggal_transaksi", "DESC"]],
        include: [
          {
            model: Kamar,
            as: "kamar",
            attributes: ["id", "nomor_kamar", "harga_bulanan", "tipe_kamar"]
          }
        ]
      });

      if (!transaksi) {
        return res.status(200).json(response(200, "Success", {
          hasTransaksi: false,
          status: null
        }));
      }

      return res.status(200).json(response(200, "Success", {
        hasTransaksi: true,
        status: transaksi.status,
        kamar: transaksi.kamar,
        durasi_sewa: transaksi.durasi_sewa,
        jumlah_bayar: transaksi.jumlah_bayar,
        tanggal_transaksi: transaksi.tanggal_transaksi,
        createdAt: transaksi.createdAt
      }));
    } catch (error) {
      return res.status(500).json(response(500, "Server Error", error.message));
    }
  },

  // Method sinkronisasi persetujuan transaksi dari Admin
  approveTransaksiAdmin: async (req, res) => {
    try {
      const { id } = req.params;
      const transaksi = await Transaksi.findByPk(id);

      if (!transaksi) {
        return res.status(404).json(response(404, "Transaksi tidak ditemukan"));
      }

      transaksi.status = "approved";
      await transaksi.save();

      if (transaksi.kamar_id) {
        await Kamar.update(
          { status: "terisi" },
          { where: { id: transaksi.kamar_id } }
        );
      }

      return res.status(200).json(response(200, "Transaksi berhasil disetujui dan kamar telah dialokasikan"));
    } catch (error) {
      return res.status(500).json(response(500, "Server Error", error.message));
    }
  }
};