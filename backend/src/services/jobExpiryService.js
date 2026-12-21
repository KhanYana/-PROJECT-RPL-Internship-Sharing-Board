const cron = require('node-cron');
const db = require('../config/db');

const EXPIRY_CRON_SCHEDULE = process.env.EXPIRY_CRON_SCHEDULE || '0 * * * *';
const EXPIRY_TIMEZONE = process.env.EXPIRY_TIMEZONE || 'Asia/Jakarta';

/**
 * Menutup otomatis lowongan berstatus POSTED yang tenggat waktunya sudah terlewati (FR-07 / UC-08).
 * Mengembalikan daftar lowongan yang berubah menjadi CLOSED.
 */
const closeExpiredJobs = async () => {
  const result = await db.query(
    `UPDATE jobs
     SET status = 'CLOSED', updated_at = CURRENT_TIMESTAMP
     WHERE status = 'POSTED'
       AND deadline < CURRENT_DATE
     RETURNING job_id, title, deadline`
  );

  if (result.rows.length > 0) {
    console.log(`[JobExpiry] ${result.rows.length} lowongan otomatis ditutup (CLOSED).`);
  }

  return result.rows;
};

/**
 * Menjalankan pemeriksaan awal saat server mulai, lalu menjadwalkan pemeriksaan berkala via node-cron.
 */
const startJobExpiryScheduler = () => {
  const runSafely = async (triggerLabel) => {
    try {
      await closeExpiredJobs();
    } catch (error) {
      console.error(`[JobExpiry] Gagal menjalankan penutupan otomatis (${triggerLabel}):`, error.message);
    }
  };

  runSafely('startup');

  if (!cron.validate(EXPIRY_CRON_SCHEDULE)) {
    console.error(`[JobExpiry] Jadwal cron tidak valid: "${EXPIRY_CRON_SCHEDULE}". Penutupan terjadwal tidak aktif.`);
    return null;
  }

  const task = cron.schedule(
    EXPIRY_CRON_SCHEDULE,
    () => {
      runSafely('cron');
    },
    {
      timezone: EXPIRY_TIMEZONE,
    }
  );

  console.log(`[JobExpiry] Scheduler aktif (${EXPIRY_CRON_SCHEDULE}, zona waktu ${EXPIRY_TIMEZONE}).`);
  return task;
};

module.exports = {
  closeExpiredJobs,
  startJobExpiryScheduler,
};
