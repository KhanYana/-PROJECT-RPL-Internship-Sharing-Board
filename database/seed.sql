-- ====================================================================
-- SEED DATA: INTERNSHIP SHARING BOARD
-- Data awal untuk pengujian sistem (Admin, Company, Mahasiswa, Kategori, Lowongan)
-- Password default untuk semua akun: "password123"
-- Hash bcrypt 10 salt rounds untuk "password123": 
-- $2a$10$3.8cMi8m3/2uvZ602epNMeyqIy.z9yPNbuC9gN5fa/lQTrllASNTG
-- ====================================================================

-- 1. Insert Kategori (Category)
INSERT INTO categories (category_name) VALUES
('Software Engineering'),
('UI/UX Design'),
('Data Science & AI'),
('Digital Marketing'),
('Product Management'),
('Finance & Accounting');

-- 2. Insert Lokasi (Location)
INSERT INTO locations (city, province) VALUES
('Jakarta Selatan', 'DKI Jakarta'),
('Tangerang Selatan', 'Banten'),
('Bandung', 'Jawa Barat'),
('Surabaya', 'Jawa Timur'),
('Yogyakarta', 'DI Yogyakarta'),
('Remote', 'Seluruh Indonesia');

-- 3. Insert Akun Default Admin (FR-08)
INSERT INTO admins (name, email, password_hash) VALUES
('Super Admin', 'admin@internshipboard.id', '$2a$10$3.8cMi8m3/2uvZ602epNMeyqIy.z9yPNbuC9gN5fa/lQTrllASNTG');

-- 4. Insert Akun Default Perusahaan (Company)
INSERT INTO companies (company_name, company_email, password_hash) VALUES
('PT Teknologi Nusantara', 'hr@teknus.co.id', '$2a$10$3.8cMi8m3/2uvZ602epNMeyqIy.z9yPNbuC9gN5fa/lQTrllASNTG'),
('Inovasi Digital Kreatif', 'recruitment@inovasidigital.com', '$2a$10$3.8cMi8m3/2uvZ602epNMeyqIy.z9yPNbuC9gN5fa/lQTrllASNTG');

-- 5. Insert Akun Default Mahasiswa (User)
INSERT INTO users (name, email, password_hash) VALUES
('Aisyah Alimah', 'aisyah@mhs.uinjkt.ac.id', '$2a$10$3.8cMi8m3/2uvZ602epNMeyqIy.z9yPNbuC9gN5fa/lQTrllASNTG'),
('Budi Santoso', 'budi.santoso@student.id', '$2a$10$3.8cMi8m3/2uvZ602epNMeyqIy.z9yPNbuC9gN5fa/lQTrllASNTG');

-- 6. Insert Contoh Lowongan Magang (Jobs)
-- Job 1: Lowongan dari Perusahaan (Sudah Terverifikasi & Diposting) - Indikator Hijau (Deadline masih lama)
INSERT INTO jobs (
    company_id, admin_id, category_id, location_id, company_name, title, 
    description, requirements, work_type, duration, deadline, application_link, status
) VALUES (
    1, 1, 1, 1, 'PT Teknologi Nusantara', 'Fullstack Web Developer Intern',
    'Membantu pengembangan fitur frontend dan backend sistem web internal perusahaan menggunakan React dan Node.js.',
    '1. Mahasiswa semester 5-7 Informatika/Sistem Informasi.\n2. Menguasai dasar JavaScript, HTML, CSS.\n3. Nilai plus jika memahami React dan PostgreSQL.',
    'Hybrid', '6 Bulan', CURRENT_DATE + INTERVAL '25 days', 'https://teknus.co.id/career/apply-dev', 'POSTED'
);

-- Job 2: Lowongan dari Sumber Publik (Diunggah oleh Admin) - Indikator Oranye (Deadline mendekat)
INSERT INTO jobs (
    company_id, admin_id, category_id, location_id, company_name, title, 
    description, requirements, work_type, duration, deadline, application_link, status
) VALUES (
    NULL, 1, 2, 6, 'Gojek (Sumber Publik: LinkedIn)', 'UI/UX Designer Intern',
    'Berkolaborasi dengan tim produk untuk merancang mockup dan user flow produk mobile apps.',
    '1. Portofolio desain Figma.\n2. Memahami prinsip User-Centered Design.\n3. Mahasiswa aktif semua jurusan.',
    'WFH', '3 Bulan', CURRENT_DATE + INTERVAL '2 days', 'https://linkedin.com/jobs/view/12345', 'POSTED'
);

-- Job 3: Lowongan Pengajuan Perusahaan (Masih Menunggu Verifikasi Admin)
INSERT INTO jobs (
    company_id, admin_id, category_id, location_id, company_name, title, 
    description, requirements, work_type, duration, deadline, application_link, status
) VALUES (
    2, NULL, 3, 2, 'Inovasi Digital Kreatif', 'Data Analyst Intern',
    'Membantu pembersihan dataset dan pembuatan dashboard performa mingguan perusahaan.',
    '1. Menguasai SQL dan Python (Pandas/Matplotlib).\n2. Memiliki pemikiran analitis yang tajam.',
    'WFO', '3 Bulan', CURRENT_DATE + INTERVAL '14 days', 'https://inovasidigital.com/intern-da', 'PENDING'
);

-- 7. Insert Riwayat Verifikasi (Job_Verification) untuk Job 1
INSERT INTO job_verifications (job_id, admin_id, status, note, verified_at) VALUES
(1, 1, 'APPROVED', 'Informasi lowongan lengkap, kontak terverifikasi resmi.', CURRENT_TIMESTAMP);

-- 8. Insert Bookmark Contoh untuk Mahasiswa
INSERT INTO bookmarks (user_id, job_id) VALUES
(1, 1);
