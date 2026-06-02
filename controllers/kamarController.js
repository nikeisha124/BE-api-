const Validator = require("fastest-validator");
const v = new Validator();
const { response } = require("../helpers/response.formatter");
const { Kamar } = require("../models");
const fs = require("fs");
const path = require("path");

module.exports = {
  // Method untuk membuat data Kamar baru
  createKamar: async (req, res) => {
    try {
      const { nomor_kamar, tipe_kamar, harga_bulanan, fasilitas, status } = req.body;

      // Validasi input menggunakan fastest-validator
      const schema = {
        nomor_kamar: { type: "string", min: 1 },
        tipe_kamar: { type: "string", min: 3 },
        harga_bulanan: { type: "number", convert: true, positive: true },
        fasilitas: { type: "string", optional: true },
        status: { type: "enum", values: ["tersedia", "dipesan", "terisi", "perbaikan"], optional: true }
      };

      const dataToValidate = {
        nomor_kamar,
        tipe_kamar,
        harga_bulanan,
        fasilitas,
        status
      };

      const validate = v.validate(dataToValidate, schema);
      if (validate.length > 0) {
        // Jika validasi gagal dan ada file terupload, hapus file tersebut
        if (req.file) {
          const filepath = path.join(__dirname, "../public/uploads/kamar", req.file.filename);
          if (fs.existsSync(filepath)) fs.unlinkSync(filepath);
        }
        return res.status(400).json(response(400, "Validation Error", validate));
      }

      // Cek apakah nomor kamar sudah terdaftar
      const existingKamar = await Kamar.findOne({ where: { nomor_kamar } });
      if (existingKamar) {
        if (req.file) {
          const filepath = path.join(__dirname, "../public/uploads/kamar", req.file.filename);
          if (fs.existsSync(filepath)) fs.unlinkSync(filepath);
        }
        return res.status(400).json(response(400, `Kamar dengan nomor ${nomor_kamar} sudah terdaftar`));
      }

      // Menyimpan path foto kamar
      const fotoUrl = req.file ? `/uploads/kamar/${req.file.filename}` : null;

      const kamar = await Kamar.create({
        nomor_kamar,
        tipe_kamar,
        harga_bulanan: parseInt(harga_bulanan),
        fasilitas: fasilitas || "",
        status: status || "tersedia",
        foto_url: fotoUrl
      });

      return res.status(201).json(response(201, "Kamar berhasil ditambahkan", kamar));
    } catch (error) {
      return res.status(500).json(response(500, "Server Error", error.message));
    }
  },

  // Method untuk mengambil semua data kamar
  getAllKamar: async (req, res) => {
    try {
      const kamar = await Kamar.findAll({
        order: [["nomor_kamar", "ASC"]]
      });
      return res.status(200).json(response(200, "Success", kamar));
    } catch (error) {
      return res.status(500).json(response(500, "Server Error", error.message));
    }
  },

  // Method untuk memperbarui data kamar berdasarkan ID
  updateKamar: async (req, res) => {
    try {
      const { id } = req.params;
      const { nomor_kamar, tipe_kamar, harga_bulanan, fasilitas, status } = req.body;

      // Validasi skema
      const schema = {
        nomor_kamar: { type: "string", min: 1, optional: true },
        tipe_kamar: { type: "string", min: 3, optional: true },
        harga_bulanan: { type: "number", convert: true, positive: true, optional: true },
        fasilitas: { type: "string", optional: true },
        status: { type: "enum", values: ["tersedia", "dipesan", "terisi", "perbaikan"], optional: true }
      };

      const dataToValidate = {
        nomor_kamar,
        tipe_kamar,
        harga_bulanan,
        fasilitas,
        status
      };

      const validate = v.validate(dataToValidate, schema);
      if (validate.length > 0) {
        if (req.file) {
          const filepath = path.join(__dirname, "../public/uploads/kamar", req.file.filename);
          if (fs.existsSync(filepath)) fs.unlinkSync(filepath);
        }
        return res.status(400).json(response(400, "Validation Error", validate));
      }

      const kamar = await Kamar.findByPk(id);
      if (!kamar) {
        if (req.file) {
          const filepath = path.join(__dirname, "../public/uploads/kamar", req.file.filename);
          if (fs.existsSync(filepath)) fs.unlinkSync(filepath);
        }
        return res.status(404).json(response(404, "Kamar tidak ditemukan"));
      }

      const updateData = {
        nomor_kamar: nomor_kamar || kamar.nomor_kamar,
        tipe_kamar: tipe_kamar || kamar.tipe_kamar,
        harga_bulanan: harga_bulanan ? parseInt(harga_bulanan) : kamar.harga_bulanan,
        fasilitas: fasilitas !== undefined ? fasilitas : kamar.fasilitas,
        status: status || kamar.status
      };

      if (req.file) {
        // Hapus foto lama jika ada
        const oldFotoUrl = kamar.getDataValue("foto_url");
        if (oldFotoUrl) {
          const filename = path.basename(oldFotoUrl);
          const oldPath = path.join(__dirname, "../public/uploads/kamar", filename);
          if (fs.existsSync(oldPath)) fs.unlinkSync(oldPath);
        }
        updateData.foto_url = `/uploads/kamar/${req.file.filename}`;
      }

      await kamar.update(updateData);
      
      const updatedKamar = await Kamar.findByPk(id);
      return res.status(200).json(response(200, "Kamar berhasil diperbarui", updatedKamar));
    } catch (error) {
      return res.status(500).json(response(500, "Server Error", error.message));
    }
  },

  // Method untuk menghapus kamar berdasarkan ID
  deleteKamar: async (req, res) => {
    try {
      const { id } = req.params;
      const kamar = await Kamar.findByPk(id);
      if (!kamar) {
        return res.status(404).json(response(404, "Kamar tidak ditemukan"));
      }

      // Hapus foto jika ada
      const fotoUrl = kamar.getDataValue("foto_url");
      if (fotoUrl) {
        const filename = path.basename(fotoUrl);
        const filepath = path.join(__dirname, "../public/uploads/kamar", filename);
        if (fs.existsSync(filepath)) fs.unlinkSync(filepath);
      }

      await kamar.destroy();
      return res.status(200).json(response(200, "Kamar berhasil dihapus"));
    } catch (error) {
      return res.status(500).json(response(500, "Server Error", error.message));
    }
  }
};