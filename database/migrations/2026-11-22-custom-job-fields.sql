-- Jalankan sekali pada database yang sudah menggunakan schema.sql sebelumnya.
-- Nilai lama tetap dibaca dari tabel categories dan locations; pengajuan baru
-- menyimpan kategori/lokasi bebas pada kolom teks berikut.
ALTER TABLE jobs
  ALTER COLUMN category_id DROP NOT NULL,
  ALTER COLUMN location_id DROP NOT NULL;

ALTER TABLE jobs
  ADD COLUMN IF NOT EXISTS category_custom VARCHAR(100),
  ADD COLUMN IF NOT EXISTS location_custom VARCHAR(200);

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conrelid = 'jobs'::regclass
      AND conname = 'jobs_category_source_required'
  ) THEN
    ALTER TABLE jobs
      ADD CONSTRAINT jobs_category_source_required
      CHECK (category_id IS NOT NULL OR category_custom IS NOT NULL);
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conrelid = 'jobs'::regclass
      AND conname = 'jobs_location_source_required'
  ) THEN
    ALTER TABLE jobs
      ADD CONSTRAINT jobs_location_source_required
      CHECK (location_id IS NOT NULL OR location_custom IS NOT NULL);
  END IF;
END $$;
