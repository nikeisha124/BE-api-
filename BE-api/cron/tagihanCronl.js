const cron = require('node-cron');
const { Tagihan, User, Kamar } = require('../models');
const { Op } = require('sequelize');

// Fungsi untuk cek tagihan jatuh tempo
const checkTagihanJatuhTempo = () => {
  // Jalankan setiap hari jam 00:00 (tengah malam)
  cron.schedule('0 0 * * *', async () => {
    console.log('🔍 [CRON] Mengecek tagihan jatuh tempo...', new Date().toLocaleString());
    
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    
    try {
      // Cari tagihan yang jatuh tempo hari ini dan masih 'belum_bayar'
      const tagihanJatuhTempo = await Tagihan.findAll({
        where: {
          status: 'belum_bayar',
          jatuh_tempo: {
            [Op.lte]: today
          }
        },
        include: [
          { model: User, as: 'user', attributes: ['id', 'nama', 'email'] },
          { model: Kamar, as: 'kamar', attributes: ['id', 'nomor_kamar'] }
        ]
      });
      
      if (tagihanJatuhTempo.length > 0) {
        console.log(` [CRON] Ditemukan ${tagihanJatuhTempo.length} tagihan jatuh tempo:`);
        
        tagihanJatuhTempo.forEach(t => {
          console.log(`   - ${t.user?.nama} (Kamar ${t.kamar?.nomor_kamar}) - Jatuh tempo: ${new Date(t.jatuh_tempo).toLocaleDateString('id-ID')}`);
        });
        
        // TODO: Bisa kirim notifikasi atau email di sini
      } else {
        console.log(' [CRON] Tidak ada tagihan jatuh tempo hari ini.');
      }
      
    } catch (error) {
      console.error('[CRON] Error cek tagihan:', error.message);
    }
  });
  
  console.log('⏰ [CRON] Scheduler tagihan jatuh tempo berjalan (cek setiap jam 00:00)');
};

// Fungsi untuk cek tagihan yang akan jatuh tempo besok (untuk notifikasi)
const checkTagihanAkanJatuhTempo = () => {
  // Jalankan setiap hari jam 08:00 pagi
  cron.schedule('0 8 * * *', async () => {
    console.log('🔔 [CRON] Mengecek tagihan yang akan jatuh tempo besok...', new Date().toLocaleString());
    
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    tomorrow.setHours(0, 0, 0, 0);
    
    const dayAfterTomorrow = new Date(tomorrow);
    dayAfterTomorrow.setDate(dayAfterTomorrow.getDate() + 1);
    
    try {
      const tagihanAkanJatuhTempo = await Tagihan.findAll({
        where: {
          status: 'belum_bayar',
          jatuh_tempo: {
            [Op.gte]: tomorrow,
            [Op.lt]: dayAfterTomorrow
          }
        },
        include: [
          { model: User, as: 'user', attributes: ['id', 'nama', 'email'] },
          { model: Kamar, as: 'kamar', attributes: ['id', 'nomor_kamar'] }
        ]
      });
      
      if (tagihanAkanJatuhTempo.length > 0) {
        console.log(`📋 [CRON] ${tagihanAkanJatuhTempo.length} tagihan akan jatuh tempo besok:`);
        
        tagihanAkanJatuhTempo.forEach(t => {
          console.log(`   - ${t.user?.nama} (Kamar ${t.kamar?.nomor_kamar}) - Jatuh tempo: ${new Date(t.jatuh_tempo).toLocaleDateString('id-ID')}`);
        });
      }
      
    } catch (error) {
      console.error('❌ [CRON] Error cek tagihan akan jatuh tempo:', error.message);
    }
  });
  
  console.log('⏰ [CRON] Scheduler notifikasi tagihan berjalan (cek setiap jam 08:00)');
};

module.exports = {
  checkTagihanJatuhTempo,
  checkTagihanAkanJatuhTempo
};