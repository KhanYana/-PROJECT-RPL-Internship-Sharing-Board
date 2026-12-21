const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const db = require('../config/db');

// Helper untuk generate JWT token
const generateToken = (payload) => {
  const secret = process.env.JWT_SECRET;
  if (!secret || !secret.trim()) {
    throw new Error('JWT_SECRET belum dikonfigurasi pada backend/.env.');
  }
  return jwt.sign(payload, secret, {
    expiresIn: '7d',
  });
};

/**
 * LOGIN MULTI-ROLE (FR-08 & Activity Diagram 2.4.1)
 * Memvalidasi kredensial pengguna dan menentukan perannya: admin, company, atau student.
 */
const login = async (req, res) => {
  const { email, password, role } = req.body;

  if (!email || !password) {
    return res.status(400).json({
      success: false,
      message: 'Email dan password wajib diisi.',
    });
  }

  try {
    let foundUser = null;
    let detectedRole = null;

    // 1. Jika pengguna memilih role secara eksplisit di antarmuka
    if (role === 'admin') {
      const result = await db.query('SELECT * FROM admins WHERE email = $1', [email]);
      if (result.rows.length > 0) {
        foundUser = result.rows[0];
        detectedRole = 'admin';
      }
    } else if (role === 'company') {
      const result = await db.query('SELECT * FROM companies WHERE company_email = $1', [email]);
      if (result.rows.length > 0) {
        foundUser = result.rows[0];
        detectedRole = 'company';
      }
    } else if (role === 'student') {
      const result = await db.query('SELECT * FROM users WHERE email = $1', [email]);
      if (result.rows.length > 0) {
        foundUser = result.rows[0];
        detectedRole = 'student';
      }
    } else {
      // 2. Jika tidak memilih role, cek berurutan: admin -> company -> student
      const adminRes = await db.query('SELECT * FROM admins WHERE email = $1', [email]);
      if (adminRes.rows.length > 0) {
        foundUser = adminRes.rows[0];
        detectedRole = 'admin';
      } else {
        const companyRes = await db.query('SELECT * FROM companies WHERE company_email = $1', [email]);
        if (companyRes.rows.length > 0) {
          foundUser = companyRes.rows[0];
          detectedRole = 'company';
        } else {
          const userRes = await db.query('SELECT * FROM users WHERE email = $1', [email]);
          if (userRes.rows.length > 0) {
            foundUser = userRes.rows[0];
            detectedRole = 'student';
          }
        }
      }
    }

    // Jika akun tidak ditemukan di ketiga tabel
    if (!foundUser) {
      return res.status(401).json({
        success: false,
        message: 'Kredensial tidak valid: email tidak terdaftar.',
      });
    }

    // Verifikasi password dengan hash bcrypt
    const isMatch = await bcrypt.compare(password, foundUser.password_hash);
    if (!isMatch) {
      return res.status(401).json({
        success: false,
        message: 'Kredensial tidak valid: kata sandi salah.',
      });
    }

    // Siapkan data pengguna & token
    const userId = foundUser.admin_id || foundUser.company_id || foundUser.user_id;
    const userName = foundUser.name || foundUser.company_name;

    const token = generateToken({
      id: userId,
      name: userName,
      email: foundUser.email || foundUser.company_email,
      role: detectedRole,
    });

    return res.status(200).json({
      success: true,
      message: 'Login berhasil.',
      token,
      user: {
        id: userId,
        name: userName,
        email: foundUser.email || foundUser.company_email,
        role: detectedRole,
      },
    });
  } catch (error) {
    console.error('Error saat login:', error);
    return res.status(500).json({
      success: false,
      message: 'Terjadi kesalahan pada server saat proses autentikasi.',
    });
  }
};

/**
 * REGISTER MAHASISWA (STUDENT)
 */
const registerStudent = async (req, res) => {
  const { name, email, password } = req.body;

  if (!name || !email || !password) {
    return res.status(400).json({
      success: false,
      message: 'Nama lengkap, email, dan password wajib diisi.',
    });
  }

  try {
    // Cek apakah email sudah digunakan
    const checkEmail = await db.query('SELECT email FROM users WHERE email = $1', [email]);
    if (checkEmail.rows.length > 0) {
      return res.status(409).json({
        success: false,
        message: 'Email sudah terdaftar. Silakan login atau gunakan email lain.',
      });
    }

    const salt = await bcrypt.genSalt(10);
    const passwordHash = await bcrypt.hash(password, salt);

    const insertResult = await db.query(
      'INSERT INTO users (name, email, password_hash) VALUES ($1, $2, $3) RETURNING user_id, name, email, created_at',
      [name, email, passwordHash]
    );

    const newUser = insertResult.rows[0];
    const token = generateToken({
      id: newUser.user_id,
      name: newUser.name,
      email: newUser.email,
      role: 'student',
    });

    return res.status(201).json({
      success: true,
      message: 'Registrasi mahasiswa berhasil.',
      token,
      user: {
        id: newUser.user_id,
        name: newUser.name,
        email: newUser.email,
        role: 'student',
      },
    });
  } catch (error) {
    console.error('Error register mahasiswa:', error);
    return res.status(500).json({
      success: false,
      message: 'Gagal mendaftarkan akun mahasiswa.',
    });
  }
};

/**
 * REGISTER PERUSAHAAN (COMPANY)
 */
const registerCompany = async (req, res) => {
  const { company_name, company_email, password } = req.body;

  if (!company_name || !company_email || !password) {
    return res.status(400).json({
      success: false,
      message: 'Nama perusahaan, email resmi, dan password wajib diisi.',
    });
  }

  try {
    const checkEmail = await db.query('SELECT company_email FROM companies WHERE company_email = $1', [company_email]);
    if (checkEmail.rows.length > 0) {
      return res.status(409).json({
        success: false,
        message: 'Email perusahaan sudah terdaftar.',
      });
    }

    const salt = await bcrypt.genSalt(10);
    const passwordHash = await bcrypt.hash(password, salt);

    const insertResult = await db.query(
      'INSERT INTO companies (company_name, company_email, password_hash) VALUES ($1, $2, $3) RETURNING company_id, company_name, company_email, created_at',
      [company_name, company_email, passwordHash]
    );

    const newCompany = insertResult.rows[0];
    const token = generateToken({
      id: newCompany.company_id,
      name: newCompany.company_name,
      email: newCompany.company_email,
      role: 'company',
    });

    return res.status(201).json({
      success: true,
      message: 'Registrasi akun perusahaan berhasil.',
      token,
      user: {
        id: newCompany.company_id,
        name: newCompany.company_name,
        email: newCompany.company_email,
        role: 'company',
      },
    });
  } catch (error) {
    console.error('Error register perusahaan:', error);
    return res.status(500).json({
      success: false,
      message: 'Gagal mendaftarkan akun perusahaan.',
    });
  }
};

/**
 * GET PROFILE SAYA (Verifikasi Sesi)
 */
const getMyProfile = async (req, res) => {
  return res.status(200).json({
    success: true,
    user: req.user,
  });
};

module.exports = {
  login,
  registerStudent,
  registerCompany,
  getMyProfile,
};
