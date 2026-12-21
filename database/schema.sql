-- ====================================================================
-- DATABASE SCHEMA: INTERNSHIP SHARING BOARD
-- Disusun berdasarkan ERD Dokumen Laporan Analisis Kebutuhan & Pemodelan
-- RDBMS Target: PostgreSQL
-- ====================================================================

-- 1. Hapus tabel jika sudah ada (urutan drop dari dependent ke parent)
DROP TABLE IF EXISTS job_verifications CASCADE;
DROP TABLE IF EXISTS bookmarks CASCADE;
DROP TABLE IF EXISTS jobs CASCADE;
DROP TABLE IF EXISTS locations CASCADE;
DROP TABLE IF EXISTS categories CASCADE;
DROP TABLE IF EXISTS users CASCADE;
DROP TABLE IF EXISTS companies CASCADE;
DROP TABLE IF EXISTS admins CASCADE;

-- 2. TABEL: Admin (Pengelola Sistem)
CREATE TABLE admins (
    admin_id SERIAL PRIMARY KEY,
    name VARCHAR(150) NOT NULL,
    email VARCHAR(150) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 3. TABEL: Company (Perusahaan Penyedia Lowongan)
CREATE TABLE companies (
    company_id SERIAL PRIMARY KEY,
    company_name VARCHAR(150) NOT NULL,
    company_email VARCHAR(150) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 4. TABEL: User (Mahasiswa Pencari Lowongan)
CREATE TABLE users (
    user_id SERIAL PRIMARY KEY,
    name VARCHAR(150) NOT NULL,
    email VARCHAR(150) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 5. TABEL: Category (Kategori / Bidang Lowongan)
CREATE TABLE categories (
    category_id SERIAL PRIMARY KEY,
    category_name VARCHAR(100) NOT NULL UNIQUE
);

-- 6. TABEL: Location (Lokasi Penempatan Magang)
CREATE TABLE locations (
    location_id SERIAL PRIMARY KEY,
    city VARCHAR(100) NOT NULL,
    province VARCHAR(100) NOT NULL
);

-- 7. TABEL: Job (Entitas Utama Lowongan Magang)
-- Catatan ERD:
-- - company_id nullable (lowongan sumber publik dari medsos tidak terkait akun perusahaan)
-- - admin_id nullable (lowongan pengajuan langsung dari perusahaan)
-- - category_id/location_id nullable untuk data katalog lama; pengajuan perusahaan
--   dapat menyimpan teks kategori/lokasi bebas pada category_custom/location_custom
-- - work_type: 'WFH', 'WFO', 'Hybrid'
-- - status: 'PENDING' (menunggu verifikasi/publikasi), 'APPROVED' (pengajuan perusahaan disetujui), 'POSTED' (diposting), 'REJECTED' (ditolak), 'CLOSED' (tenggat waktu tercapai)
CREATE TABLE jobs (
    job_id SERIAL PRIMARY KEY,
    company_id INT REFERENCES companies(company_id) ON DELETE SET NULL,
    admin_id INT REFERENCES admins(admin_id) ON DELETE SET NULL,
    category_id INT REFERENCES categories(category_id) ON DELETE RESTRICT,
    location_id INT REFERENCES locations(location_id) ON DELETE RESTRICT,
    category_custom VARCHAR(100),
    location_custom VARCHAR(200),
    company_name VARCHAR(150) NOT NULL,
    title VARCHAR(200) NOT NULL,
    description TEXT NOT NULL,
    requirements TEXT NOT NULL,
    work_type VARCHAR(20) NOT NULL CHECK (work_type IN ('WFH', 'WFO', 'Hybrid')),
    duration VARCHAR(50) NOT NULL,
    deadline DATE NOT NULL,
    application_link VARCHAR(500) NOT NULL,
    status VARCHAR(30) NOT NULL DEFAULT 'PENDING' CHECK (status IN ('PENDING', 'APPROVED', 'POSTED', 'REJECTED', 'CLOSED')),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT jobs_category_source_required CHECK (category_id IS NOT NULL OR category_custom IS NOT NULL),
    CONSTRAINT jobs_location_source_required CHECK (location_id IS NOT NULL OR location_custom IS NOT NULL)
);

-- Index untuk mempercepat query pencarian kata kunci dan filter bidang/lokasi (FR-05)
CREATE INDEX idx_jobs_category ON jobs(category_id);
CREATE INDEX idx_jobs_location ON jobs(location_id);
CREATE INDEX idx_jobs_status ON jobs(status);
CREATE INDEX idx_jobs_deadline ON jobs(deadline);
CREATE INDEX idx_jobs_title ON jobs USING gin(to_tsvector('indonesian', title));

-- 8. TABEL: Bookmark (Lowongan yang Disimpan Mahasiswa)
CREATE TABLE bookmarks (
    bookmark_id SERIAL PRIMARY KEY,
    user_id INT NOT NULL REFERENCES users(user_id) ON DELETE CASCADE,
    job_id INT NOT NULL REFERENCES jobs(job_id) ON DELETE CASCADE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uq_user_job UNIQUE (user_id, job_id)
);

-- 9. TABEL: Job_Verification (Riwayat Verifikasi oleh Admin)
CREATE TABLE job_verifications (
    verification_id SERIAL PRIMARY KEY,
    job_id INT NOT NULL REFERENCES jobs(job_id) ON DELETE CASCADE,
    admin_id INT NOT NULL REFERENCES admins(admin_id) ON DELETE CASCADE,
    status VARCHAR(50) NOT NULL CHECK (status IN ('PENDING', 'APPROVED', 'REJECTED')),
    note TEXT,
    verified_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);
