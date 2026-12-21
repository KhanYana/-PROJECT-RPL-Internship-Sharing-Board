const express = require('express');
const router = express.Router();
const authController = require('../controllers/authController');
const { authenticateToken } = require('../middleware/authMiddleware');

// POST /api/auth/login (Login untuk Admin, Perusahaan, Mahasiswa)
router.post('/login', authController.login);

// POST /api/auth/register-student (Registrasi Akun Mahasiswa)
router.post('/register-student', authController.registerStudent);

// POST /api/auth/register-company (Registrasi Akun Perusahaan)
router.post('/register-company', authController.registerCompany);

// GET /api/auth/me (Cek Sesi User Aktif)
router.get('/me', authenticateToken, authController.getMyProfile);

module.exports = router;
