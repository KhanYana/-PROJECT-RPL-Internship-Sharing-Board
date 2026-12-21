const db = require('../config/db');
const { generateVerificationEmail } = require('../services/aiEmailService');
const { sendVerificationEmail } = require('../services/emailService');

const jobSelect = `SELECT jobs.job_id, jobs.title, jobs.description, jobs.requirements,
                          jobs.work_type, jobs.duration, jobs.deadline, jobs.application_link,
                          jobs.status, jobs.created_at, jobs.updated_at, jobs.company_name, jobs.company_id, jobs.admin_id,
                          COALESCE(jobs.category_custom, categories.category_name) AS category_name,
                          COALESCE(jobs.location_custom, CONCAT_WS(', ', locations.city, locations.province)) AS location,
                          COALESCE(verification.history, '[]'::json) AS verification_history
                   FROM jobs
                   LEFT JOIN categories ON categories.category_id = jobs.category_id
                   LEFT JOIN locations ON locations.location_id = jobs.location_id
                   LEFT JOIN LATERAL (
                     SELECT json_agg(
                       json_build_object(
                         'status', job_verifications.status,
                         'note', job_verifications.note,
                         'verified_at', job_verifications.verified_at,
                         'admin_name', admins.name
                       ) ORDER BY job_verifications.verified_at, job_verifications.verification_id
                     ) AS history
                     FROM job_verifications
                     JOIN admins ON admins.admin_id = job_verifications.admin_id
                     WHERE job_verifications.job_id = jobs.job_id
                   ) verification ON TRUE`;

const getDatabaseErrorMessage = (action, error) => {
  if (error.code === '42703' || error.code === '42P01') {
    return 'Skema PostgreSQL belum lengkap. Jalankan database/migrations/2026-11-22-custom-job-fields.sql pada database internship_board, lalu mulai ulang backend.';
  }
  if (error.code && error.code.startsWith('08')) {
    return 'Backend tidak dapat terhubung ke PostgreSQL. Periksa layanan PostgreSQL dan konfigurasi DB di backend/.env.';
  }
  if (error.code === '23502' || error.code === '23503' || error.code === '23514') {
    return 'Data pengajuan tidak sesuai dengan skema PostgreSQL. Pastikan migrasi sudah diterapkan dan periksa kembali kolom yang dikirim.';
  }
  return `${action} (kode database: ${error.code || 'tidak diketahui'}). Periksa log backend untuk detail teknis.`;
};

const getMyJobs = async (req, res) => {
  try {
    const result = await db.query(
      `${jobSelect}
       WHERE jobs.company_id = $1
       ORDER BY jobs.created_at DESC, jobs.job_id DESC`,
      [req.user.id]
    );

    return res.status(200).json({
      success: true,
      jobs: result.rows,
    });
  } catch (error) {
    console.error('Error mengambil pengajuan lowongan perusahaan:', error);
    return res.status(500).json({
      success: false,
      message: getDatabaseErrorMessage('Gagal mengambil daftar pengajuan lowongan.', error),
    });
  }
};

const getPublishedJobs = async (req, res) => {
  const { q, category, work_type: workType } = req.query;
  if (
    (q !== undefined && (typeof q !== 'string' || q.trim().length > 200)) ||
    (category !== undefined && (typeof category !== 'string' || category.trim().length > 100)) ||
    (workType !== undefined && !['WFH', 'WFO', 'Hybrid'].includes(workType))
  ) {
    return res.status(400).json({
      success: false,
      message: 'Filter pencarian lowongan tidak valid.',
    });
  }

  const filters = [];
  const values = [];
  const addFilter = (sql, value) => {
    values.push(value);
    filters.push(sql.replace('?', `$${values.length}`));
  };
  if (q?.trim()) {
    addFilter(
      `CONCAT_WS(' ', jobs.title, jobs.company_name,
        COALESCE(jobs.category_custom, categories.category_name, ''),
        COALESCE(jobs.location_custom, CONCAT_WS(', ', locations.city, locations.province), ''))
       ILIKE ?`,
      `%${q.trim()}%`
    );
  }
  if (category?.trim()) {
    addFilter(
      `LOWER(COALESCE(jobs.category_custom, categories.category_name, '')) = LOWER(?)`,
      category.trim()
    );
  }
  if (workType) {
    addFilter('jobs.work_type = ?', workType);
  }

  try {
    const result = await db.query(
      `${jobSelect}
       WHERE jobs.status = 'POSTED'
         AND jobs.deadline >= CURRENT_DATE
         ${filters.length ? `AND ${filters.join('\n         AND ')}` : ''}
       ORDER BY jobs.created_at DESC, jobs.job_id DESC`,
      values
    );
    return res.status(200).json({ success: true, jobs: result.rows });
  } catch (error) {
    console.error('Error mengambil lowongan terbit:', error);
    return res.status(500).json({
      success: false,
      message: getDatabaseErrorMessage('Gagal mengambil lowongan terbit.', error),
    });
  }
};

const getAdminPendingJobs = async (req, res) => {
  try {
    const result = await db.query(
      `${jobSelect}
       WHERE jobs.status = 'PENDING'
         AND (jobs.company_id IS NOT NULL OR jobs.admin_id IS NOT NULL)
       ORDER BY jobs.created_at ASC, jobs.job_id ASC`
    );
    return res.status(200).json({ success: true, jobs: result.rows });
  } catch (error) {
    console.error('Error mengambil antrean verifikasi:', error);
    return res.status(500).json({
      success: false,
      message: getDatabaseErrorMessage('Gagal mengambil antrean verifikasi.', error),
    });
  }
};

const getAdminApprovedJobs = async (req, res) => {
  try {
    const result = await db.query(
      `${jobSelect}
       WHERE jobs.company_id IS NOT NULL AND jobs.status = 'APPROVED'
       ORDER BY jobs.updated_at ASC, jobs.job_id ASC`
    );
    return res.status(200).json({ success: true, jobs: result.rows });
  } catch (error) {
    console.error('Error mengambil lowongan yang disetujui:', error);
    return res.status(500).json({
      success: false,
      message: getDatabaseErrorMessage('Gagal mengambil lowongan yang disetujui.', error),
    });
  }
};

const getAdminDecidedJobs = async (req, res) => {
  try {
    const result = await db.query(
      `${jobSelect}
       WHERE jobs.company_id IS NOT NULL AND jobs.status IN ('APPROVED', 'REJECTED')
       ORDER BY jobs.updated_at DESC, jobs.job_id DESC`
    );
    return res.status(200).json({ success: true, jobs: result.rows });
  } catch (error) {
    console.error('Error mengambil keputusan verifikasi:', error);
    return res.status(500).json({
      success: false,
      message: getDatabaseErrorMessage('Gagal mengambil keputusan verifikasi.', error),
    });
  }
};

const getAdminClosedJobs = async (req, res) => {
  try {
    const result = await db.query(
      `${jobSelect}
       WHERE jobs.status = 'CLOSED'
       ORDER BY jobs.deadline DESC, jobs.updated_at DESC, jobs.job_id DESC`
    );
    return res.status(200).json({ success: true, jobs: result.rows });
  } catch (error) {
    console.error('Error mengambil lowongan yang ditutup:', error);
    return res.status(500).json({
      success: false,
      message: getDatabaseErrorMessage('Gagal mengambil daftar lowongan yang ditutup.', error),
    });
  }
};

const verifyJob = async (req, res) => {
  const { status, note = '' } = req.body || {};
  if (!['APPROVED', 'REJECTED'].includes(status) || typeof note !== 'string') {
    return res.status(400).json({
      success: false,
      message: 'Status verifikasi atau catatan tidak valid.',
    });
  }
  if (status === 'REJECTED' && !note.trim()) {
    return res.status(400).json({
      success: false,
      message: 'Catatan wajib diisi saat menolak pengajuan.',
    });
  }
  if (note.length > 2000) {
    return res.status(400).json({
      success: false,
      message: 'Catatan verifikasi maksimal 2000 karakter.',
    });
  }

  const jobId = Number(req.params.jobId);
  if (!Number.isInteger(jobId) || jobId < 1) {
    return res.status(400).json({ success: false, message: 'ID lowongan tidak valid.' });
  }

  let client;
  let verifiedJobInfo = null;
  try {
    client = await db.pool.connect();
    await client.query('BEGIN');
    const updated = await client.query(
      `UPDATE jobs
       SET status = $1, updated_at = CURRENT_TIMESTAMP
       FROM companies
       WHERE jobs.job_id = $2
         AND jobs.company_id = companies.company_id
         AND jobs.status = 'PENDING'
       RETURNING jobs.job_id, jobs.title, jobs.company_name, companies.company_email`,
      [status, jobId]
    );
    if (!updated.rows.length) {
      await client.query('ROLLBACK');
      const exists = await db.query(
        'SELECT status FROM jobs WHERE job_id = $1 AND company_id IS NOT NULL',
        [jobId]
      );
      if (!exists.rows.length) {
        return res.status(404).json({ success: false, message: 'Pengajuan perusahaan tidak ditemukan.' });
      }
      return res.status(409).json({
        success: false,
        message: `Pengajuan tidak lagi menunggu verifikasi (status saat ini: ${exists.rows[0].status}).`,
      });
    }

    verifiedJobInfo = updated.rows[0];

    await client.query(
      `INSERT INTO job_verifications (job_id, admin_id, status, note)
       VALUES ($1, $2, $3, $4)`,
      [jobId, req.user.id, status, note.trim() || null]
    );
    await client.query('COMMIT');
  } catch (error) {
    if (client) {
      try {
        await client.query('ROLLBACK');
      } catch (rollbackError) {
        console.error('Error membatalkan transaksi verifikasi lowongan:', rollbackError);
      }
    }
    console.error('Error memverifikasi lowongan:', error);
    return res.status(500).json({
      success: false,
      message: getDatabaseErrorMessage('Gagal memverifikasi pengajuan.', error),
    });
  } finally {
    if (client) client.release();
  }

  let notification = {
    sent: false,
    source: 'fallback',
    recipient: verifiedJobInfo?.company_email || null,
    message: 'Notifikasi email belum dikirim.',
  };

  try {
    const emailDraft = await generateVerificationEmail({
      companyName: verifiedJobInfo.company_name,
      jobTitle: verifiedJobInfo.title,
      status,
      note: note.trim(),
      adminName: req.user.name,
    });

    const emailResult = await sendVerificationEmail({
      to: verifiedJobInfo.company_email,
      subject: emailDraft.subject,
      text: emailDraft.text,
      html: emailDraft.html,
    });

    notification = {
      sent: emailResult.sent,
      source: emailDraft.source,
      recipient: emailResult.recipient,
      aiWarning: emailDraft.aiWarning || null,
      error: emailResult.error || null,
      message: emailResult.sent
        ? `Email notifikasi (${emailDraft.source === 'ai' ? 'AI' : 'template fallback'}) berhasil dikirim ke ${emailResult.recipient}.`
        : `Email notifikasi belum terkirim ke ${emailResult.recipient || 'perusahaan'}: ${emailResult.error}`,
    };
  } catch (notifyError) {
    console.error('Error memproses notifikasi email verifikasi:', notifyError);
    notification = {
      sent: false,
      source: 'fallback',
      recipient: verifiedJobInfo?.company_email || null,
      error: notifyError.message || 'Kesalahan saat memproses notifikasi email.',
      message: 'Hasil verifikasi tersimpan, namun email notifikasi gagal diproses.',
    };
  }

  return res.status(200).json({
    success: true,
    message: status === 'APPROVED'
      ? 'Pengajuan diterima. Terbitkan lowongan secara terpisah agar tampil untuk mahasiswa.'
      : 'Pengajuan ditolak dan catatan tersimpan.',
    status,
    notification,
  });
};

const cancelJobDecision = async (req, res) => {
  const jobId = Number(req.params.jobId);
  if (!Number.isInteger(jobId) || jobId < 1) {
    return res.status(400).json({ success: false, message: 'ID lowongan tidak valid.' });
  }

  let client;
  try {
    client = await db.pool.connect();
    await client.query('BEGIN');
    const current = await client.query(
      `SELECT status FROM jobs
       WHERE job_id = $1 AND company_id IS NOT NULL
       FOR UPDATE`,
      [jobId]
    );
    if (!current.rows.length) {
      await client.query('ROLLBACK');
      return res.status(404).json({ success: false, message: 'Pengajuan perusahaan tidak ditemukan.' });
    }

    const previousStatus = current.rows[0].status;
    if (!['APPROVED', 'REJECTED'].includes(previousStatus)) {
      await client.query('ROLLBACK');
      return res.status(409).json({
        success: false,
        message: previousStatus === 'POSTED'
          ? 'Keputusan tidak dapat dibatalkan karena lowongan sudah diterbitkan.'
          : `Keputusan tidak dapat dibatalkan pada status ${previousStatus}.`,
      });
    }

    const updated = await client.query(
      `UPDATE jobs SET status = 'PENDING', updated_at = CURRENT_TIMESTAMP
       WHERE job_id = $1 AND status = $2
       RETURNING job_id`,
      [jobId, previousStatus]
    );
    if (!updated.rows.length) {
      await client.query('ROLLBACK');
      return res.status(409).json({ success: false, message: 'Status pengajuan berubah. Muat ulang halaman dan coba kembali.' });
    }

    await client.query(
      `INSERT INTO job_verifications (job_id, admin_id, status, note)
       VALUES ($1, $2, 'PENDING', $3)`,
      [
        jobId,
        req.user.id,
        `Keputusan ${previousStatus === 'APPROVED' ? 'Disetujui' : 'Ditolak'} dibatalkan oleh admin. Keputusan dan catatan sebelumnya tetap tersimpan pada riwayat.`,
      ]
    );
    await client.query('COMMIT');

    return res.status(200).json({
      success: true,
      message: 'Keputusan dibatalkan. Pengajuan kembali ke antrean verifikasi; riwayat keputusan tetap tersimpan.',
      status: 'PENDING',
    });
  } catch (error) {
    if (client) {
      try {
        await client.query('ROLLBACK');
      } catch (rollbackError) {
        console.error('Error membatalkan transaksi keputusan lowongan:', rollbackError);
      }
    }
    console.error('Error membatalkan keputusan lowongan:', error);
    return res.status(500).json({
      success: false,
      message: getDatabaseErrorMessage('Gagal membatalkan keputusan.', error),
    });
  } finally {
    if (client) client.release();
  }
};

const publishApprovedJob = async (req, res) => {
  const jobId = Number(req.params.jobId);
  if (!Number.isInteger(jobId) || jobId < 1) {
    return res.status(400).json({ success: false, message: 'ID lowongan tidak valid.' });
  }

  try {
    const result = await db.query(
      `UPDATE jobs
       SET status = 'POSTED', admin_id = $1, updated_at = CURRENT_TIMESTAMP
       WHERE job_id = $2 AND company_id IS NOT NULL AND status = 'APPROVED'
       RETURNING job_id`,
      [req.user.id, jobId]
    );
    if (!result.rows.length) {
      const current = await db.query(
        'SELECT status, company_id FROM jobs WHERE job_id = $1',
        [jobId]
      );
      if (!current.rows.length || current.rows[0].company_id === null) {
        return res.status(404).json({ success: false, message: 'Lowongan perusahaan yang disetujui tidak ditemukan.' });
      }
      return res.status(409).json({
        success: false,
        message: `Lowongan hanya dapat diterbitkan setelah disetujui (status saat ini: ${current.rows[0].status}).`,
      });
    }
    return res.status(200).json({
      success: true,
      message: 'Lowongan berhasil diterbitkan dan kini terlihat oleh mahasiswa.',
    });
  } catch (error) {
    console.error('Error menerbitkan lowongan:', error);
    return res.status(500).json({
      success: false,
      message: getDatabaseErrorMessage('Gagal menerbitkan lowongan.', error),
    });
  }
};

const createPublicJob = async (req, res) => {
  const body = req.body || {};
  const {
    company_name, category, location, title, description, requirements,
    work_type, duration, deadline, application_link,
  } = body;
  const values = [company_name, category, location, title, description, requirements, work_type, duration, deadline, application_link];
  if (values.some((value) => typeof value !== 'string' || !value.trim())) {
    return res.status(400).json({ success: false, message: 'Semua kolom lowongan publik wajib diisi.' });
  }
  if (work_type && !['WFH', 'WFO', 'Hybrid'].includes(work_type)) {
    return res.status(400).json({ success: false, message: 'Tipe kerja tidak valid.' });
  }
  if (
    company_name.length > 150 || category.length > 100 || location.length > 200 ||
    title.length > 200 || duration.length > 50 || application_link.length > 500 ||
    description.length > 10000 || requirements.length > 10000
  ) {
    return res.status(400).json({ success: false, message: 'Salah satu kolom melebihi batas panjang yang diizinkan.' });
  }
  const deadlineDate = new Date(`${deadline}T00:00:00.000Z`);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(deadline) || Number.isNaN(deadlineDate.getTime()) || deadlineDate.toISOString().slice(0, 10) !== deadline) {
    return res.status(400).json({ success: false, message: 'Tanggal tenggat tidak valid.' });
  }
  let applicationUrl;
  try {
    applicationUrl = new URL(application_link);
  } catch {
    return res.status(400).json({ success: false, message: 'Tautan pendaftaran harus berupa URL yang valid.' });
  }
  if (!['http:', 'https:'].includes(applicationUrl.protocol)) {
    return res.status(400).json({ success: false, message: 'Tautan pendaftaran harus menggunakan HTTP atau HTTPS.' });
  }

  try {
    const result = await db.query(
      `INSERT INTO jobs (
         company_id, admin_id, category_custom, location_custom, company_name, title,
         description, requirements, work_type, duration, deadline, application_link, status
       )
       VALUES (NULL, $1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, 'PENDING')
       RETURNING job_id, title, status`,
      [
        req.user.id, category.trim(), location.trim(), company_name.trim(), title.trim(),
        description.trim(), requirements.trim(), work_type, duration.trim(), deadline,
        application_link.trim(),
      ]
    );
    return res.status(201).json({
      success: true,
      message: 'Lowongan sumber publik berhasil disimpan dan masuk ke antrean admin untuk ditinjau sebelum diterbitkan.',
      job: result.rows[0],
    });
  } catch (error) {
    console.error('Error membuat lowongan publik:', error);
    return res.status(500).json({
      success: false,
      message: getDatabaseErrorMessage('Gagal menerbitkan lowongan publik.', error),
    });
  }
};

const publishAdminPendingJob = async (req, res) => {
  const jobId = Number(req.params.jobId);
  if (!Number.isInteger(jobId) || jobId < 1) {
    return res.status(400).json({ success: false, message: 'ID lowongan tidak valid.' });
  }

  try {
    const result = await db.query(
      `UPDATE jobs
       SET status = 'POSTED', admin_id = $2, updated_at = CURRENT_TIMESTAMP
       WHERE job_id = $1 AND company_id IS NULL AND status = 'PENDING'
       RETURNING job_id`,
      [jobId, req.user.id]
    );
    if (!result.rows.length) {
      const current = await db.query(
        'SELECT status, company_id FROM jobs WHERE job_id = $1',
        [jobId]
      );
      if (!current.rows.length || current.rows[0].company_id !== null) {
        return res.status(404).json({ success: false, message: 'Lowongan sumber publik admin tidak ditemukan.' });
      }
      return res.status(409).json({
        success: false,
        message: `Lowongan sumber publik tidak lagi menunggu publikasi (status saat ini: ${current.rows[0].status}).`,
      });
    }

    return res.status(200).json({
      success: true,
      message: 'Lowongan sumber publik berhasil diterbitkan dan kini terlihat oleh mahasiswa.',
    });
  } catch (error) {
    console.error('Error menerbitkan lowongan sumber publik:', error);
    return res.status(500).json({
      success: false,
      message: getDatabaseErrorMessage('Gagal menerbitkan lowongan sumber publik.', error),
    });
  }
};

const deleteAdminPendingPublicJob = async (req, res) => {
  const jobId = Number(req.params.jobId);
  if (!Number.isInteger(jobId) || jobId < 1) {
    return res.status(400).json({ success: false, message: 'ID lowongan tidak valid.' });
  }

  try {
    const result = await db.query(
      `DELETE FROM jobs
       WHERE job_id = $1 AND company_id IS NULL AND status = 'PENDING'
       RETURNING job_id, title`,
      [jobId]
    );
    if (!result.rows.length) {
      const current = await db.query(
        'SELECT status, company_id FROM jobs WHERE job_id = $1',
        [jobId]
      );
      if (!current.rows.length || current.rows[0].company_id !== null) {
        return res.status(404).json({ success: false, message: 'Lowongan sumber publik tidak ditemukan.' });
      }
      return res.status(409).json({
        success: false,
        message: `Lowongan sumber publik tidak dapat dibatalkan karena status saat ini ${current.rows[0].status}.`,
      });
    }

    return res.status(200).json({
      success: true,
      message: `Lowongan sumber publik "${result.rows[0].title}" dibatalkan dan dihapus dari antrean.`,
    });
  } catch (error) {
    console.error('Error membatalkan lowongan sumber publik:', error);
    return res.status(500).json({
      success: false,
      message: getDatabaseErrorMessage('Gagal membatalkan lowongan sumber publik.', error),
    });
  }
};

const createJob = async (req, res) => {
  const body = req.body || {};
  const {
    category,
    location,
    title,
    description,
    requirements,
    work_type,
    duration,
    deadline,
    application_link,
  } = body;

  const requiredValues = [
    category,
    location,
    title,
    description,
    requirements,
    work_type,
    duration,
    deadline,
    application_link,
  ];

  const textValues = [category, location, title, description, requirements, work_type, duration, deadline, application_link];
  if (textValues.some((value) => typeof value !== 'string')) {
    return res.status(400).json({
      success: false,
      message: 'Format data pengajuan lowongan tidak valid.',
    });
  }

  if (requiredValues.some((value) => value === undefined || value === null || String(value).trim() === '')) {
    return res.status(400).json({
      success: false,
      message: 'Semua kolom pengajuan lowongan wajib diisi.',
    });
  }

  if (!['WFH', 'WFO', 'Hybrid'].includes(work_type)) {
    return res.status(400).json({
      success: false,
      message: 'Tipe kerja tidak valid.',
    });
  }

  const deadlineDate = new Date(`${deadline}T00:00:00.000Z`);
  if (
    !/^\d{4}-\d{2}-\d{2}$/.test(deadline) ||
    Number.isNaN(deadlineDate.getTime()) ||
    deadlineDate.toISOString().slice(0, 10) !== deadline
  ) {
    return res.status(400).json({
      success: false,
      message: 'Tanggal tenggat tidak valid.',
    });
  }

  let applicationUrl;
  try {
    applicationUrl = new URL(application_link);
  } catch {
    return res.status(400).json({
      success: false,
      message: 'Tautan pendaftaran harus berupa URL yang valid.',
    });
  }
  if (!['http:', 'https:'].includes(applicationUrl.protocol)) {
    return res.status(400).json({
      success: false,
      message: 'Tautan pendaftaran harus menggunakan HTTP atau HTTPS.',
    });
  }

  if (
    category.trim().length > 100 ||
    location.trim().length > 200 ||
    title.length > 200 ||
    duration.length > 50 ||
    application_link.length > 500
  ) {
    return res.status(400).json({
      success: false,
      message: 'Kategori, lokasi, judul, durasi, atau tautan melebihi batas panjang yang diizinkan.',
    });
  }

  try {
    const result = await db.query(
      `INSERT INTO jobs (
         company_id, category_id, location_id, category_custom, location_custom, company_name, title,
         description, requirements, work_type, duration, deadline,
         application_link, status
       )
       SELECT company_id, NULL, NULL, $2, $3, company_name, $4, $5, $6, $7, $8, $9, $10, 'PENDING'
       FROM companies
       WHERE company_id = $1
       RETURNING job_id, title, description, requirements, work_type, duration,
                 deadline, application_link, category_custom AS category_name,
                 location_custom AS location, company_name, status, created_at`,
      [
        req.user.id,
        category.trim(),
        location.trim(),
        title.trim(),
        description.trim(),
        requirements.trim(),
        work_type,
        duration.trim(),
        deadline,
        application_link.trim(),
      ]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Akun perusahaan tidak ditemukan.',
      });
    }

    return res.status(201).json({
      success: true,
      message: 'Pengajuan lowongan berhasil dikirim dan menunggu verifikasi.',
      job: result.rows[0],
    });
  } catch (error) {
    console.error('Error menyimpan pengajuan lowongan:', error);
    return res.status(500).json({
      success: false,
      message: getDatabaseErrorMessage('Gagal menyimpan pengajuan lowongan.', error),
    });
  }
};

module.exports = {
  getMyJobs,
  createJob,
  getPublishedJobs,
  getAdminPendingJobs,
  getAdminApprovedJobs,
  getAdminDecidedJobs,
  getAdminClosedJobs,
  verifyJob,
  cancelJobDecision,
  publishApprovedJob,
  publishAdminPendingJob,
  deleteAdminPendingPublicJob,
  createPublicJob,
};
