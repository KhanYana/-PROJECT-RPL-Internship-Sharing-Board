const db = require('../config/db');

const getBookmarks = async (req, res) => {
  try {
    const result = await db.query(
      `SELECT jobs.job_id, jobs.title, jobs.description, jobs.requirements,
              jobs.work_type, jobs.duration, jobs.deadline, jobs.application_link,
              jobs.status, jobs.created_at, jobs.updated_at, jobs.company_name,
              COALESCE(jobs.category_custom, categories.category_name) AS category_name,
              COALESCE(jobs.location_custom, CONCAT_WS(', ', locations.city, locations.province)) AS location
       FROM bookmarks
       JOIN jobs ON jobs.job_id = bookmarks.job_id
       LEFT JOIN categories ON categories.category_id = jobs.category_id
       LEFT JOIN locations ON locations.location_id = jobs.location_id
       WHERE bookmarks.user_id = $1
         AND jobs.status = 'POSTED'
         AND jobs.deadline >= CURRENT_DATE
       ORDER BY bookmarks.created_at DESC, jobs.job_id DESC`,
      [req.user.id]
    );

    return res.status(200).json({ success: true, jobs: result.rows });
  } catch (error) {
    console.error('Error mengambil lowongan tersimpan:', error);
    return res.status(500).json({
      success: false,
      message: 'Gagal mengambil daftar lowongan tersimpan.',
    });
  }
};

const saveBookmark = async (req, res) => {
  const jobId = Number(req.params.jobId);
  if (!Number.isInteger(jobId) || jobId < 1) {
    return res.status(400).json({ success: false, message: 'ID lowongan tidak valid.' });
  }

  try {
    const result = await db.query(
      `INSERT INTO bookmarks (user_id, job_id)
       SELECT $1, jobs.job_id
       FROM jobs
       WHERE jobs.job_id = $2
         AND jobs.status = 'POSTED'
         AND jobs.deadline >= CURRENT_DATE
       ON CONFLICT (user_id, job_id) DO UPDATE
         SET user_id = EXCLUDED.user_id
       RETURNING bookmark_id`,
      [req.user.id, jobId]
    );

    if (!result.rows.length) {
      return res.status(404).json({
        success: false,
        message: 'Lowongan aktif yang diterbitkan tidak ditemukan.',
      });
    }

    return res.status(200).json({ success: true, message: 'Lowongan berhasil disimpan.' });
  } catch (error) {
    console.error('Error menyimpan lowongan:', error);
    return res.status(500).json({ success: false, message: 'Gagal menyimpan lowongan.' });
  }
};

const deleteBookmark = async (req, res) => {
  const jobId = Number(req.params.jobId);
  if (!Number.isInteger(jobId) || jobId < 1) {
    return res.status(400).json({ success: false, message: 'ID lowongan tidak valid.' });
  }

  try {
    const result = await db.query(
      'DELETE FROM bookmarks WHERE user_id = $1 AND job_id = $2 RETURNING bookmark_id',
      [req.user.id, jobId]
    );
    if (!result.rows.length) {
      return res.status(404).json({ success: false, message: 'Lowongan tidak ada di daftar tersimpan.' });
    }
    return res.status(200).json({ success: true, message: 'Lowongan dihapus dari daftar tersimpan.' });
  } catch (error) {
    console.error('Error menghapus lowongan tersimpan:', error);
    return res.status(500).json({ success: false, message: 'Gagal menghapus lowongan tersimpan.' });
  }
};

module.exports = { getBookmarks, saveBookmark, deleteBookmark };
