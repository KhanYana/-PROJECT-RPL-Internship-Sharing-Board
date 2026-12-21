const jwt = require('jsonwebtoken');

const getJwtSecret = () => {
  const secret = process.env.JWT_SECRET;
  if (!secret || !secret.trim()) {
    throw new Error('JWT_SECRET belum dikonfigurasi pada backend/.env.');
  }
  return secret;
};

// Middleware untuk memvalidasi JWT token
const authenticateToken = (req, res, next) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1]; // Format: Bearer <TOKEN>

  if (!token) {
    return res.status(401).json({
      success: false,
      message: 'Akses ditolak. Token autentikasi tidak ditemukan.',
    });
  }

  let secret;
  try {
    secret = getJwtSecret();
  } catch (error) {
    console.error('Konfigurasi JWT error:', error.message);
    return res.status(500).json({
      success: false,
      message: 'Konfigurasi autentikasi server belum lengkap.',
    });
  }

  jwt.verify(token, secret, (err, user) => {
    if (err) {
      return res.status(403).json({
        success: false,
        message: 'Sesi kedaluwarsa atau token tidak valid.',
      });
    }
    req.user = user; // { id, name, email, role }
    next();
  });
};

// Middleware untuk otorisasi hak akses berdasarkan peran (Role-Based Access Control)
// allowedRoles: ['admin', 'company', 'student']
const authorizeRoles = (...allowedRoles) => {
  return (req, res, next) => {
    if (!req.user || !allowedRoles.includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: `Akses dilarang. Fitur ini hanya untuk peran: ${allowedRoles.join(', ')}.`,
      });
    }
    next();
  };
};

module.exports = {
  authenticateToken,
  authorizeRoles,
};
