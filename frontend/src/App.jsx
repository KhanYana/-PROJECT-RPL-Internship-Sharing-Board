import React, { useEffect, useState } from 'react';
import { AuthProvider, useAuth } from './context/AuthContext';
import Login from './pages/Login';
import Register from './pages/Register';
import { api } from './services/api';
import { 
  Briefcase, 
  LogOut, 
  GraduationCap, 
  Building2, 
  ShieldCheck, 
  Search, 
  PlusCircle, 
  CheckSquare, 
  Clock, 
  CheckCircle, 
  XCircle,
  Mail,
  Trash2,
  Bookmark,
  X
} from 'lucide-react';

const statusPresentation = {
  PENDING: { label: 'Menunggu Verifikasi', className: 'bg-amber-100 text-amber-800' },
  APPROVED: { label: 'Disetujui', className: 'bg-blue-100 text-blue-800' },
  POSTED: { label: 'Aktif / Diposting', className: 'bg-emerald-100 text-emerald-800' },
  REJECTED: { label: 'Ditolak', className: 'bg-rose-100 text-rose-800' },
  CLOSED: { label: 'Ditutup', className: 'bg-rose-100 text-rose-800' },
};

const getDaysUntilDeadline = (deadline) => {
  if (!deadline) return null;
  const datePart = String(deadline).slice(0, 10);
  const [year, month, day] = datePart.split('-').map(Number);
  if (!year || !month || !day) return null;
  const now = new Date();
  const todayUtc = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
  const deadlineUtc = Date.UTC(year, month - 1, day);
  return Math.round((deadlineUtc - todayUtc) / 86400000);
};

const getDeadlineIndicator = (deadline, status) => {
  const daysLeft = getDaysUntilDeadline(deadline);

  if (status === 'CLOSED' || (daysLeft !== null && daysLeft < 0)) {
    return {
      color: 'red',
      label: 'Ditutup (Tenggat tercapai)',
      dotClass: 'bg-rose-500',
      badgeClass: 'bg-rose-50 text-rose-700 border border-rose-200',
    };
  }

  if (daysLeft !== null && daysLeft < 3) {
    return {
      color: 'orange',
      label: daysLeft === 0 ? 'Tenggat hari ini' : `Tenggat mendekat (${daysLeft} hari lagi)`,
      dotClass: 'bg-amber-500',
      badgeClass: 'bg-amber-50 text-amber-800 border border-amber-200',
    };
  }

  return {
    color: 'green',
    label: daysLeft !== null ? `Aktif (${daysLeft} hari lagi)` : 'Aktif',
    dotClass: 'bg-emerald-500',
    badgeClass: 'bg-emerald-50 text-emerald-700 border border-emerald-200',
  };
};

function DeadlineBadge({ deadline, status }) {
  const indicator = getDeadlineIndicator(deadline, status);
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${indicator.badgeClass}`}>
      <span className={`h-2 w-2 rounded-full ${indicator.dotClass}`} aria-hidden="true" />
      {indicator.label}
    </span>
  );
}

const verificationLabel = (verification) => {
  if (verification.status === 'PENDING' && verification.note?.startsWith('Keputusan ')) {
    return 'Keputusan dibatalkan';
  }
  if (verification.status === 'APPROVED') return 'Disetujui';
  if (verification.status === 'REJECTED') return 'Ditolak';
  return 'Menunggu verifikasi';
};

function CompanyDashboard({ user, token }) {
  const [jobs, setJobs] = useState([]);
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [formError, setFormError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');

  const loadCompanyData = async () => {
    setIsLoading(true);
    setError('');
    try {
      const jobsResult = await api.getMyJobs(token);
      if (!jobsResult.success) {
        throw new Error(jobsResult.message || 'Gagal memuat data perusahaan.');
      }
      setJobs(jobsResult.jobs);
    } catch (loadError) {
      setError(loadError.message || 'Tidak dapat terhubung ke server.');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadCompanyData();
  }, [token]);

  const handleSubmit = async (event) => {
    event.preventDefault();
    const form = event.currentTarget;
    setFormError('');
    setSuccessMessage('');
    setIsSubmitting(true);

    const job = Object.fromEntries(new FormData(form).entries());

    try {
      const result = await api.createJob(token, job);
      if (!result.success) {
        throw new Error(result.message || 'Pengajuan lowongan gagal disimpan.');
      }
      setSuccessMessage(result.message);
      setIsFormOpen(false);
      form.reset();
      await loadCompanyData();
    } catch (submitError) {
      setFormError(submitError.message || 'Tidak dapat terhubung ke server.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const formatDeadline = (deadline) => new Date(`${deadline.slice(0, 10)}T00:00:00`).toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });

  return (
    <div className="space-y-6">
      <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200 flex flex-col sm:flex-row sm:justify-between sm:items-center gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900">Portal Perusahaan</h2>
          <p className="text-sm text-slate-600 mt-1">
            Kirimkan lowongan magang baru untuk diverifikasi admin dan pantau status publikasinya.
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            setFormError('');
            setSuccessMessage('');
            setIsFormOpen(true);
          }}
          className="inline-flex items-center justify-center px-4 py-2.5 bg-blue-600 text-white rounded-xl text-xs font-semibold hover:bg-blue-700 shadow-md shadow-blue-500/20 transition"
        >
          <PlusCircle className="w-4 h-4 mr-1.5" /> + Ajukan Lowongan Baru
        </button>
      </div>

      {successMessage && (
        <p role="status" className="p-3 rounded-xl bg-emerald-50 text-emerald-800 text-sm">{successMessage}</p>
      )}
      {error && <p role="alert" className="p-3 rounded-xl bg-rose-50 text-rose-700 text-sm">{error}</p>}

      {isFormOpen && (
        <section className="bg-white rounded-2xl shadow-sm border border-slate-200 p-5 sm:p-6">
          <h3 className="font-bold text-slate-900">Form Pengajuan Lowongan (FR-01)</h3>
          <p className="text-xs text-slate-500 mt-1">Nama perusahaan menggunakan akun terdaftar: {user.name}</p>
          {formError && <p role="alert" className="mt-4 text-sm text-rose-700">{formError}</p>}
          <form onSubmit={handleSubmit} className="mt-5 grid grid-cols-1 md:grid-cols-2 gap-4">
            <label className="text-sm font-medium text-slate-700">
              Posisi magang
              <input name="title" required maxLength="200" placeholder="Contoh: Frontend Developer Intern" className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm placeholder:text-slate-400" />
            </label>
            <label className="text-sm font-medium text-slate-700">
              Kategori
              <input name="category" required maxLength="100" placeholder="Contoh: Software Engineering" className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm placeholder:text-slate-400" />
            </label>
            <label className="text-sm font-medium text-slate-700">
              Lokasi
              <input name="location" required maxLength="200" placeholder="Contoh: Kota Semarang, Jawa Tengah" className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm placeholder:text-slate-400" />
            </label>
            <label className="text-sm font-medium text-slate-700">
              Tipe kerja
              <select name="work_type" required defaultValue="" className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm">
                <option value="" disabled>Pilih tipe kerja</option>
                <option value="WFO">WFO</option>
                <option value="WFH">WFH</option>
                <option value="Hybrid">Hybrid</option>
              </select>
            </label>
            <label className="text-sm font-medium text-slate-700">
              Durasi
              <input name="duration" required maxLength="50" placeholder="Contoh: 3 Bulan" className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />
            </label>
            <label className="text-sm font-medium text-slate-700">
              Tenggat pendaftaran
              <input name="deadline" type="date" required min={new Date().toISOString().slice(0, 10)} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />
            </label>
            <label className="md:col-span-2 text-sm font-medium text-slate-700">
              Deskripsi pekerjaan
              <textarea name="description" required rows="3" className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />
            </label>
            <label className="md:col-span-2 text-sm font-medium text-slate-700">
              Persyaratan
              <textarea name="requirements" required rows="3" className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />
            </label>
            <label className="md:col-span-2 text-sm font-medium text-slate-700">
              Tautan pendaftaran (URL https://)
              <input name="application_link" type="url" required maxLength="500" placeholder="https://..." className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />
            </label>
            <div className="md:col-span-2 flex justify-end gap-3">
              <button type="button" onClick={() => setIsFormOpen(false)} className="px-4 py-2 rounded-lg border border-slate-300 text-sm text-slate-700">
                Batal
              </button>
              <button type="submit" disabled={isSubmitting} className="px-4 py-2 rounded-lg bg-blue-600 text-white text-sm font-semibold disabled:opacity-50">
                {isSubmitting ? 'Mengirim...' : 'Kirim Pengajuan'}
              </button>
            </div>
          </form>
        </section>
      )}

      <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
        <div className="p-5 border-b border-slate-200">
          <h3 className="font-bold text-slate-800 text-sm">Status Pengajuan Lowongan Saya (FR-02)</h3>
        </div>
        {isLoading ? (
          <p className="p-5 text-sm text-slate-500">Memuat daftar pengajuan...</p>
        ) : jobs.length === 0 ? (
          <p className="p-5 text-sm text-slate-500">Belum ada lowongan yang diajukan.</p>
        ) : (
          <div className="divide-y divide-slate-100">
            {jobs.map((job) => {
              const status = statusPresentation[job.status] || { label: job.status, className: 'bg-slate-100 text-slate-700' };
              return (
                <article key={job.job_id} className="p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                  <div>
                    <h4 className="font-bold text-slate-900 text-sm">{job.title}</h4>
                    <p className="text-xs text-slate-500 mt-1">
                      {job.category_name} • {job.location} • Tenggat: {formatDeadline(job.deadline)} • {job.work_type} • {job.duration}
                    </p>
                    <details className="mt-3 text-sm text-slate-700">
                      <summary className="w-fit cursor-pointer font-semibold text-blue-700 hover:text-blue-800">
                        Lihat detail lowongan
                      </summary>
                      <div className="mt-3 space-y-3 rounded-xl bg-slate-50 p-4">
                        <div>
                          <h5 className="text-xs font-bold uppercase tracking-wide text-slate-500">Deskripsi</h5>
                          <p className="mt-1 whitespace-pre-wrap">{job.description}</p>
                        </div>
                        <div>
                          <h5 className="text-xs font-bold uppercase tracking-wide text-slate-500">Persyaratan</h5>
                          <p className="mt-1 whitespace-pre-wrap">{job.requirements}</p>
                        </div>
                        <p><span className="font-semibold">Perusahaan:</span> {job.company_name}</p>
                        <p><span className="font-semibold">Tipe kerja:</span> {job.work_type} • {job.duration}</p>
                        <p><span className="font-semibold">Tenggat:</span> {formatDeadline(job.deadline)}</p>
                        <p>
                          <span className="font-semibold">Tautan pendaftaran:</span>{' '}
                          <a
                            href={job.application_link}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="break-all text-blue-700 underline hover:text-blue-900"
                          >
                            {job.application_link}
                          </a>
                        </p>
                        {job.verification_history?.length > 0 && (
                          <div>
                            <h5 className="text-xs font-bold uppercase tracking-wide text-slate-500">Riwayat keputusan admin</h5>
                            <ul className="mt-2 space-y-2">
                              {job.verification_history.map((verification, index) => (
                                <li key={`${verification.verified_at}-${index}`} className="rounded-lg border border-slate-200 bg-white p-3">
                                  <p className="font-semibold">{verificationLabel(verification)} • {verification.admin_name}</p>
                                  {verification.note && <p className="mt-1 whitespace-pre-wrap text-slate-600">{verification.note}</p>}
                                </li>
                              ))}
                            </ul>
                          </div>
                        )}
                      </div>
                    </details>
                  </div>
                  <div className="flex flex-col items-start sm:items-end gap-2 self-start shrink-0">
                    <span className={`text-xs px-3 py-1 rounded-full font-semibold ${status.className}`}>
                      {status.label}
                    </span>
                    {(job.status === 'POSTED' || job.status === 'CLOSED' || getDaysUntilDeadline(job.deadline) < 0) && (
                      <DeadlineBadge deadline={job.deadline} status={job.status} />
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

function JobDetails({ job, triggerClassName = 'mt-3' }) {
  const [isOpen, setIsOpen] = useState(false);
  const formattedDeadline = new Date(`${String(job.deadline).slice(0, 10)}T00:00:00`).toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });

  return (
    <>
      <button
        type="button"
        onClick={() => setIsOpen(true)}
        className={`${triggerClassName} w-fit text-sm font-semibold text-blue-700 hover:text-blue-800`}
      >
        Lihat detail lengkap
      </button>
      {isOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setIsOpen(false);
          }}
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby={`job-detail-title-${job.job_id}`}
            className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white p-5 shadow-2xl sm:p-7"
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-sm font-semibold text-blue-700">{job.company_name}</p>
                <h2 id={`job-detail-title-${job.job_id}`} className="mt-1 text-xl font-bold text-slate-900">
                  {job.title}
                </h2>
              </div>
              <button type="button" aria-label="Tutup detail lowongan" onClick={() => setIsOpen(false)} className="rounded-lg p-2 text-slate-500 hover:bg-slate-100">
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="mt-4 flex flex-wrap items-center gap-2">
              <span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-700">{job.category_name}</span>
              <DeadlineBadge deadline={job.deadline} status={job.status} />
            </div>
            <dl className="mt-5 grid gap-3 rounded-xl bg-slate-50 p-4 text-sm sm:grid-cols-2">
              <div><dt className="font-semibold text-slate-500">Lokasi</dt><dd className="mt-1 text-slate-800">{job.location}</dd></div>
              <div><dt className="font-semibold text-slate-500">Tipe kerja</dt><dd className="mt-1 text-slate-800">{job.work_type}</dd></div>
              <div><dt className="font-semibold text-slate-500">Durasi</dt><dd className="mt-1 text-slate-800">{job.duration}</dd></div>
              <div><dt className="font-semibold text-slate-500">Tenggat pendaftaran</dt><dd className="mt-1 text-slate-800">{formattedDeadline}</dd></div>
            </dl>
            <div className="mt-5 space-y-4 text-sm text-slate-700">
              <div>
                <h3 className="font-bold text-slate-900">Deskripsi</h3>
                <p className="mt-1 whitespace-pre-wrap">{job.description}</p>
              </div>
              <div>
                <h3 className="font-bold text-slate-900">Persyaratan</h3>
                <p className="mt-1 whitespace-pre-wrap">{job.requirements}</p>
              </div>
              <div>
                <h3 className="font-bold text-slate-900">Tautan pendaftaran</h3>
                <a href={job.application_link} target="_blank" rel="noopener noreferrer" className="mt-1 block break-all text-blue-700 underline hover:text-blue-900">
                  {job.application_link}
                </a>
              </div>
              {job.verification_history?.length > 0 && (
                <div>
                  <h3 className="font-bold text-slate-900">Riwayat keputusan admin</h3>
                  <ul className="mt-2 space-y-2">
                    {job.verification_history.map((verification, index) => (
                      <li key={`${verification.verified_at}-${index}`} className="rounded-lg border border-slate-200 bg-white p-3">
                        <p className="font-semibold">{verificationLabel(verification)} • {verification.admin_name}</p>
                        {verification.note && <p className="mt-1 whitespace-pre-wrap text-slate-600">{verification.note}</p>}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          </section>
        </div>
      )}
    </>
  );
}

function AdminDashboard({ user, token }) {
  const [pendingJobs, setPendingJobs] = useState([]);
  const [approvedJobs, setApprovedJobs] = useState([]);
  const [decidedJobs, setDecidedJobs] = useState([]);
  const [closedJobs, setClosedJobs] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [savingJobId, setSavingJobId] = useState(null);
  const [notes, setNotes] = useState({});
  const [isPublicFormOpen, setIsPublicFormOpen] = useState(false);
  const [isPublicSubmitting, setIsPublicSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');
  const [notificationBanner, setNotificationBanner] = useState(null);

  const loadAdminJobs = async () => {
    setIsLoading(true);
    setError('');
    try {
      const [pendingResult, approvedResult, decidedResult, closedResult] = await Promise.all([
        api.getAdminPendingJobs(token),
        api.getAdminApprovedJobs(token),
        api.getAdminDecidedJobs(token),
        api.getAdminClosedJobs(token),
      ]);
      if (!pendingResult.success || !approvedResult.success || !decidedResult.success || !closedResult.success) {
        throw new Error(
          pendingResult.message ||
          approvedResult.message ||
          decidedResult.message ||
          closedResult.message ||
          'Gagal memuat lowongan admin.'
        );
      }
      setPendingJobs(pendingResult.jobs);
      setApprovedJobs(approvedResult.jobs);
      setDecidedJobs(decidedResult.jobs);
      setClosedJobs(closedResult.jobs);
    } catch (loadError) {
      setError(loadError.message || 'Tidak dapat terhubung ke server.');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadAdminJobs();
  }, [token]);

  const handleVerification = async (jobId, status) => {
    const note = notes[jobId] || '';
    if (status === 'REJECTED' && !note.trim()) {
      setError('Catatan wajib diisi sebelum pengajuan ditolak.');
      return;
    }
    setSavingJobId(jobId);
    setError('');
    setSuccessMessage('');
    setNotificationBanner(null);
    try {
      const result = await api.verifyJob(token, jobId, status, note);
      if (!result.success) throw new Error(result.message || 'Verifikasi gagal disimpan.');
      setSuccessMessage(result.message);
      if (result.notification) {
        setNotificationBanner(result.notification);
      }
      setNotes((current) => ({ ...current, [jobId]: '' }));
      await loadAdminJobs();
    } catch (actionError) {
      setError(actionError.message || 'Tidak dapat terhubung ke server.');
    } finally {
      setSavingJobId(null);
    }
  };

  const handlePublish = async (jobId) => {
    setSavingJobId(jobId);
    setError('');
    setSuccessMessage('');
    try {
      const result = await api.publishApprovedJob(token, jobId);
      if (!result.success) throw new Error(result.message || 'Lowongan gagal diterbitkan.');
      setSuccessMessage(result.message);
      await loadAdminJobs();
    } catch (actionError) {
      setError(actionError.message || 'Tidak dapat terhubung ke server.');
    } finally {
      setSavingJobId(null);
    }
  };

  const handlePublishPublic = async (jobId) => {
    setSavingJobId(jobId);
    setError('');
    setSuccessMessage('');
    setNotificationBanner(null);
    try {
      const result = await api.publishAdminPendingJob(token, jobId);
      if (!result.success) throw new Error(result.message || 'Lowongan sumber publik gagal diterbitkan.');
      setSuccessMessage(result.message);
      await loadAdminJobs();
    } catch (actionError) {
      setError(actionError.message || 'Tidak dapat terhubung ke server.');
    } finally {
      setSavingJobId(null);
    }
  };

  const handleDeletePublicJob = async (jobId, title) => {
    if (!window.confirm(`Batalkan dan hapus lowongan sumber publik "${title}" dari antrean?`)) {
      return;
    }
    setSavingJobId(jobId);
    setError('');
    setSuccessMessage('');
    setNotificationBanner(null);
    try {
      const result = await api.deleteAdminPendingPublicJob(token, jobId);
      if (!result.success) throw new Error(result.message || 'Lowongan sumber publik gagal dibatalkan.');
      setSuccessMessage(result.message);
      await loadAdminJobs();
    } catch (actionError) {
      setError(actionError.message || 'Tidak dapat terhubung ke server.');
    } finally {
      setSavingJobId(null);
    }
  };

  const handleCancelDecision = async (jobId) => {
    setSavingJobId(jobId);
    setError('');
    setSuccessMessage('');
    try {
      const result = await api.cancelJobDecision(token, jobId);
      if (!result.success) throw new Error(result.message || 'Keputusan gagal dibatalkan.');
      setSuccessMessage(result.message);
      await loadAdminJobs();
    } catch (actionError) {
      setError(actionError.message || 'Tidak dapat terhubung ke server.');
    } finally {
      setSavingJobId(null);
    }
  };

  const handlePublicSubmit = async (event) => {
    event.preventDefault();
    const form = event.currentTarget;
    setIsPublicSubmitting(true);
    setError('');
    setSuccessMessage('');
    const job = Object.fromEntries(new FormData(form).entries());
    try {
      const result = await api.createPublicJob(token, job);
      if (!result.success) throw new Error(result.message || 'Lowongan publik gagal diterbitkan.');
      setSuccessMessage(result.message);
      setIsPublicFormOpen(false);
      form.reset();
      await loadAdminJobs();
    } catch (submitError) {
      setError(submitError.message || 'Tidak dapat terhubung ke server.');
    } finally {
      setIsPublicSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <section className="flex flex-col gap-4 rounded-2xl border border-slate-200 bg-white p-6 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-xl font-bold text-slate-900">Dashboard Administrator</h2>
          <p className="mt-1 text-sm text-slate-600">
            Tinjau antrean pengajuan perusahaan dan lowongan sumber publik (FR-03/FR-04), lalu terbitkan hanya setelah pemeriksaan.
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            setError('');
            setSuccessMessage('');
            setIsPublicFormOpen(true);
          }}
          className="inline-flex items-center justify-center rounded-xl bg-blue-600 px-4 py-2.5 text-xs font-semibold text-white shadow-sm transition hover:bg-blue-700"
        >
          <PlusCircle className="mr-1.5 h-4 w-4" /> Posting Lowongan Publik
        </button>
      </section>

      {successMessage && <p role="status" className="rounded-xl bg-emerald-50 p-3 text-sm text-emerald-800">{successMessage}</p>}
      {notificationBanner && (
        <div
          role="status"
          className={`flex items-start gap-2.5 rounded-xl border p-3 text-sm ${
            notificationBanner.sent
              ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
              : 'border-amber-200 bg-amber-50 text-amber-900'
          }`}
        >
          <Mail className="mt-0.5 h-4 w-4 shrink-0" />
          <div>
            <p className="font-semibold">
              {notificationBanner.sent
                ? `Notifikasi Email ${notificationBanner.source === 'ai' ? 'AI' : 'Template'} Terkirim`
                : 'Status Notifikasi Email (FR-10)'}
            </p>
            <p className="mt-0.5 text-xs">{notificationBanner.message}</p>
            {notificationBanner.aiWarning && (
              <p className="mt-1 text-xs opacity-80">{notificationBanner.aiWarning}</p>
            )}
          </div>
        </div>
      )}
      {error && <p role="alert" className="rounded-xl bg-rose-50 p-3 text-sm text-rose-700">{error}</p>}

      {isPublicFormOpen && (
        <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h3 className="font-bold text-slate-900">Posting dari sumber publik (FR-04)</h3>
              <p className="mt-1 text-xs text-slate-500">Lowongan disimpan ke antrean admin dan baru tampil di katalog setelah diterbitkan.</p>
            </div>
            <button type="button" onClick={() => setIsPublicFormOpen(false)} className="text-sm text-slate-500 hover:text-slate-800">Tutup</button>
          </div>
          <form onSubmit={handlePublicSubmit} className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-2">
            <label className="text-sm font-medium text-slate-700">
              Nama perusahaan / sumber
              <input name="company_name" required maxLength="150" placeholder="Contoh: PT Contoh (Sumber: LinkedIn)" className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />
            </label>
            <label className="text-sm font-medium text-slate-700">
              Posisi magang
              <input name="title" required maxLength="200" placeholder="Contoh: Data Analyst Intern" className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />
            </label>
            <label className="text-sm font-medium text-slate-700">
              Kategori
              <input name="category" required maxLength="100" placeholder="Contoh: Data Science & AI" className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />
            </label>
            <label className="text-sm font-medium text-slate-700">
              Lokasi
              <input name="location" required maxLength="200" placeholder="Contoh: Bandung, Jawa Barat / Remote" className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />
            </label>
            <label className="text-sm font-medium text-slate-700">
              Tipe kerja
              <select name="work_type" required defaultValue="" className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm">
                <option value="" disabled>Pilih tipe kerja</option>
                <option value="WFO">WFO</option>
                <option value="WFH">WFH</option>
                <option value="Hybrid">Hybrid</option>
              </select>
            </label>
            <label className="text-sm font-medium text-slate-700">
              Durasi
              <input name="duration" required maxLength="50" placeholder="Contoh: 3 Bulan" className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />
            </label>
            <label className="text-sm font-medium text-slate-700">
              Tenggat pendaftaran
              <input name="deadline" type="date" required min={new Date().toISOString().slice(0, 10)} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />
            </label>
            <label className="text-sm font-medium text-slate-700 md:col-span-2">
              Tautan pendaftaran
              <input name="application_link" type="url" required maxLength="500" placeholder="https://..." className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />
            </label>
            <label className="text-sm font-medium text-slate-700 md:col-span-2">
              Deskripsi
              <textarea name="description" required rows="3" maxLength="10000" className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />
            </label>
            <label className="text-sm font-medium text-slate-700 md:col-span-2">
              Persyaratan
              <textarea name="requirements" required rows="3" maxLength="10000" className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />
            </label>
            <div className="flex justify-end md:col-span-2">
              <button type="submit" disabled={isPublicSubmitting} className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50">
                {isPublicSubmitting ? 'Menyimpan...' : 'Validasi & Masukkan Antrean'}
              </button>
            </div>
          </form>
        </section>
      )}

      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
        <div className="flex items-center justify-between border-b border-slate-200 p-5">
          <h3 className="flex items-center text-sm font-bold text-slate-800">
            <CheckSquare className="mr-2 h-4 w-4 text-blue-600" /> Antrean Admin — pengajuan & sumber publik
          </h3>
          <span className="rounded-full bg-amber-100 px-2.5 py-1 text-xs font-semibold text-amber-800">{pendingJobs.length} menunggu</span>
        </div>
        {isLoading ? <p className="p-5 text-sm text-slate-500">Memuat antrean...</p> : pendingJobs.length === 0 ? (
          <p className="p-5 text-sm text-slate-500">Tidak ada pengajuan yang menunggu verifikasi.</p>
        ) : (
          <div className="divide-y divide-slate-100">
            {pendingJobs.map((job) => (
              <article key={job.job_id} className="p-5">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                  <div>
                    <h4 className="font-bold text-slate-900">{job.title}</h4>
                    <p className="mt-1 text-xs text-slate-500">
                      <span className={`mr-1 rounded px-2 py-0.5 font-semibold ${job.company_id === null ? 'bg-purple-50 text-purple-700' : 'bg-blue-50 text-blue-700'}`}>
                        {job.company_id === null ? 'Sumber publik oleh admin' : 'Pengajuan perusahaan'}
                      </span>
                      {job.company_name} • {job.category_name} • {job.location} • {job.work_type} • {job.duration}
                    </p>
                    <JobDetails job={job} triggerClassName="" />
                  </div>
                  <div className="flex flex-col items-start sm:items-end gap-2 self-start shrink-0">
                    {job.company_id !== null && (
                      <span className="rounded-full bg-amber-100 px-3 py-1 text-xs font-semibold text-amber-800">Menunggu verifikasi</span>
                    )}
                    {getDaysUntilDeadline(job.deadline) !== null && getDaysUntilDeadline(job.deadline) < 3 && (
                      <DeadlineBadge deadline={job.deadline} status={job.status} />
                    )}
                  </div>
                </div>
                {job.company_id !== null && <label className="mt-4 block text-xs font-semibold text-slate-700">
                  Catatan admin (wajib saat menolak)
                  <textarea
                    value={notes[job.job_id] || ''}
                    onChange={(event) => setNotes((current) => ({ ...current, [job.job_id]: event.target.value }))}
                    maxLength="2000"
                    rows="2"
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-normal"
                    placeholder="Masukkan alasan penolakan atau catatan verifikasi"
                  />
                </label>}
                {job.company_id !== null ? <div className="mt-3 flex flex-wrap gap-2">
                  <button type="button" disabled={savingJobId === job.job_id} onClick={() => handleVerification(job.job_id, 'APPROVED')} className="inline-flex items-center rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-50">
                    <CheckCircle className="mr-1 h-3.5 w-3.5" /> Terima
                  </button>
                  <button type="button" disabled={savingJobId === job.job_id} onClick={() => handleVerification(job.job_id, 'REJECTED')} className="inline-flex items-center rounded-lg bg-rose-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-rose-700 disabled:opacity-50">
                    <XCircle className="mr-1 h-3.5 w-3.5" /> Tolak
                  </button>
                </div> : <div className="mt-3 flex flex-wrap gap-2">
                  <button
                    type="button"
                    disabled={savingJobId === job.job_id}
                    onClick={() => handlePublishPublic(job.job_id)}
                    className="rounded-lg bg-blue-600 px-3 py-2 text-xs font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
                  >
                    {savingJobId === job.job_id ? 'Menerbitkan...' : 'Terbitkan untuk Mahasiswa'}
                  </button>
                  <button
                    type="button"
                    disabled={savingJobId === job.job_id}
                    onClick={() => handleDeletePublicJob(job.job_id, job.title)}
                    className="inline-flex items-center rounded-lg border border-rose-300 px-3 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-50 disabled:opacity-50"
                  >
                    <Trash2 className="mr-1 h-3.5 w-3.5" /> Batalkan & Hapus
                  </button>
                </div>}
              </article>
            ))}
          </div>
        )}
      </section>

      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
        <div className="flex items-center justify-between border-b border-slate-200 p-5">
          <h3 className="font-bold text-sm text-slate-800">Keputusan verifikasi selesai</h3>
          <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-700">{decidedJobs.length} keputusan</span>
        </div>
        {isLoading ? <p className="p-5 text-sm text-slate-500">Memuat keputusan...</p> : decidedJobs.length === 0 ? (
          <p className="p-5 text-sm text-slate-500">Belum ada pengajuan yang selesai diverifikasi.</p>
        ) : (
          <div className="divide-y divide-slate-100">
            {decidedJobs.map((job) => {
              const isApproved = job.status === 'APPROVED';
              const currentDecision = [...(job.verification_history || [])].reverse()
                .find((verification) => verification.status === job.status);
              return (
                <article key={job.job_id} className="p-5">
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <h4 className="font-bold text-slate-900">{job.title}</h4>
                        <span className={`rounded-full px-3 py-1 text-xs font-semibold ${isApproved ? 'bg-emerald-100 text-emerald-800' : 'bg-rose-100 text-rose-800'}`}>
                          {isApproved ? 'Disetujui' : 'Ditolak'}
                        </span>
                      </div>
                      <p className="mt-1 text-xs text-slate-500">{job.company_name} • {job.category_name} • {job.location}</p>
                    </div>
                    <div className="flex shrink-0 flex-wrap items-center gap-2">
                      <button
                        type="button"
                        disabled={savingJobId === job.job_id}
                        onClick={() => handleCancelDecision(job.job_id)}
                        className="rounded-lg border border-amber-300 px-3 py-2 text-xs font-semibold text-amber-800 hover:bg-amber-50 disabled:opacity-50"
                      >
                        {savingJobId === job.job_id ? 'Membatalkan...' : `Batalkan ${isApproved ? 'persetujuan' : 'penolakan'}`}
                      </button>
                    </div>
                  </div>
                  <details className="mt-3 border-t border-slate-100 pt-3 text-sm text-slate-700">
                    <summary className="w-fit cursor-pointer font-semibold text-blue-700 hover:text-blue-800">
                      Lihat detail & riwayat
                    </summary>
                    <div className="mt-3 space-y-4">
                      <p>
                        <span className="font-semibold">Catatan keputusan:</span>{' '}
                        {currentDecision?.note || 'Tidak ada catatan.'}
                      </p>
                      <JobDetails job={job} triggerClassName="" />
                      <div>
                        <h5 className="text-xs font-bold uppercase tracking-wide text-slate-500">Riwayat keputusan</h5>
                        <ul className="mt-2 space-y-2">
                          {(job.verification_history || []).map((verification, index) => (
                            <li key={`${verification.verified_at}-${index}`} className="rounded-lg bg-slate-50 p-3">
                              <p className="font-semibold">{verificationLabel(verification)} • {verification.admin_name}</p>
                              <p className="mt-1 whitespace-pre-wrap">{verification.note || 'Tidak ada catatan.'}</p>
                              <time className="mt-1 block text-xs text-slate-500">
                                {new Date(verification.verified_at).toLocaleString('id-ID')}
                              </time>
                            </li>
                          ))}
                        </ul>
                      </div>
                    </div>
                  </details>
                </article>
              );
            })}
          </div>
        )}
      </section>

      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
        <div className="flex items-center justify-between border-b border-slate-200 p-5">
          <h3 className="font-bold text-sm text-slate-800">Pengajuan perusahaan disetujui — siap diterbitkan (FR-04)</h3>
          <span className="rounded-full bg-blue-100 px-2.5 py-1 text-xs font-semibold text-blue-800">{approvedJobs.length} siap terbit</span>
        </div>
        {isLoading ? <p className="p-5 text-sm text-slate-500">Memuat lowongan...</p> : approvedJobs.length === 0 ? (
          <p className="p-5 text-sm text-slate-500">Belum ada lowongan disetujui yang menunggu publikasi.</p>
        ) : (
          <div className="divide-y divide-slate-100">
            {approvedJobs.map((job) => (
              <article key={job.job_id} className="flex flex-col gap-3 p-5 sm:flex-row sm:items-start sm:justify-between">
                <div>
                  <h4 className="font-bold text-slate-900">{job.title}</h4>
                  <p className="mt-1 text-xs text-slate-500">{job.company_name} • {job.category_name} • {job.location}</p>
                  <JobDetails job={job} triggerClassName="" />
                </div>
                <div className="flex flex-col items-start sm:items-end gap-2 self-start shrink-0">
                  {getDaysUntilDeadline(job.deadline) !== null && getDaysUntilDeadline(job.deadline) < 3 && (
                    <DeadlineBadge deadline={job.deadline} status={job.status} />
                  )}
                  <button type="button" disabled={savingJobId === job.job_id} onClick={() => handlePublish(job.job_id)} className="rounded-lg bg-blue-600 px-3 py-2 text-xs font-semibold text-white hover:bg-blue-700 disabled:opacity-50">
                    {savingJobId === job.job_id ? 'Menerbitkan...' : 'Terbitkan untuk Mahasiswa'}
                  </button>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
        <div className="flex items-center justify-between border-b border-slate-200 p-5">
          <h3 className="flex items-center text-sm font-bold text-slate-800">
            <Clock className="mr-2 h-4 w-4 text-rose-600" /> Lowongan ditutup otomatis — tenggat tercapai (FR-07)
          </h3>
          <span className="rounded-full bg-rose-100 px-2.5 py-1 text-xs font-semibold text-rose-800">{closedJobs.length} ditutup</span>
        </div>
        {isLoading ? <p className="p-5 text-sm text-slate-500">Memuat lowongan ditutup...</p> : closedJobs.length === 0 ? (
          <p className="p-5 text-sm text-slate-500">Belum ada lowongan yang ditutup karena melewati tenggat waktu.</p>
        ) : (
          <div className="divide-y divide-slate-100">
            {closedJobs.map((job) => (
              <article key={job.job_id} className="flex flex-col gap-3 p-5 sm:flex-row sm:items-start sm:justify-between">
                <div>
                  <h4 className="font-bold text-slate-900">{job.title}</h4>
                  <p className="mt-1 text-xs text-slate-500">
                    <span className={`mr-1 rounded px-2 py-0.5 font-semibold ${job.company_id === null ? 'bg-purple-50 text-purple-700' : 'bg-blue-50 text-blue-700'}`}>
                      {job.company_id === null ? 'Sumber publik' : 'Perusahaan'}
                    </span>
                    {job.company_name} • {job.category_name} • {job.location} • Tenggat: {new Date(`${job.deadline.slice(0, 10)}T00:00:00`).toLocaleDateString('id-ID')}
                  </p>
                  <JobDetails job={job} triggerClassName="" />
                </div>
                <div className="self-start shrink-0">
                  <DeadlineBadge deadline={job.deadline} status={job.status} />
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

function PublishedJobsDashboard({ token, audience = 'student', savedOnly = false }) {
  const [jobs, setJobs] = useState([]);
  const [categories, setCategories] = useState([]);
  const [bookmarkedIds, setBookmarkedIds] = useState(() => new Set());
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('');
  const [workType, setWorkType] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [savingJobId, setSavingJobId] = useState(null);
  const [error, setError] = useState('');
  const [bookmarkError, setBookmarkError] = useState('');

  useEffect(() => {
    if (audience !== 'student') return undefined;
    let active = true;
    api.getBookmarks(token)
      .then((result) => {
        if (!result.success) throw new Error(result.message || 'Gagal memuat lowongan tersimpan.');
        if (active) {
          setBookmarkedIds(new Set(result.jobs.map((job) => job.job_id)));
          setBookmarkError('');
        }
      })
      .catch((loadError) => {
        if (active) setBookmarkError(loadError.message || 'Tidak dapat terhubung ke server.');
      });
    return () => { active = false; };
  }, [token, audience]);

  useEffect(() => {
    let active = true;
    setIsLoading(true);
    setError('');
    const request = savedOnly
      ? api.getBookmarks(token)
      : api.getPublishedJobs(token, { q: search.trim(), category, work_type: workType });

    request
      .then((result) => {
        if (!result.success) throw new Error(result.message || 'Gagal memuat lowongan.');
        if (active) {
          setJobs(result.jobs);
          if (savedOnly) {
            setBookmarkedIds(new Set(result.jobs.map((job) => job.job_id)));
          } else {
            setCategories((current) => [...new Set([...current, ...result.jobs.map((job) => job.category_name)])].sort());
          }
        }
      })
      .catch((loadError) => {
        if (active) {
          setJobs([]);
          setError(loadError.message || 'Tidak dapat terhubung ke server.');
        }
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });
    return () => { active = false; };
  }, [token, search, category, workType, savedOnly]);

  const visibleJobs = savedOnly
    ? jobs.filter((job) => {
      const query = search.trim().toLocaleLowerCase('id');
      const matchesSearch = !query || [job.title, job.company_name, job.category_name, job.location]
        .some((value) => value.toLocaleLowerCase('id').includes(query));
      return matchesSearch && (!category || job.category_name === category) && (!workType || job.work_type === workType);
    })
    : jobs;
  const toggleBookmark = async (job) => {
    const isSaved = bookmarkedIds.has(job.job_id);
    setSavingJobId(job.job_id);
    setBookmarkError('');
    try {
      const result = isSaved
        ? await api.deleteBookmark(token, job.job_id)
        : await api.saveBookmark(token, job.job_id);
      if (!result.success) throw new Error(result.message || 'Perubahan lowongan tersimpan gagal.');
      setBookmarkedIds((current) => {
        const next = new Set(current);
        if (isSaved) next.delete(job.job_id);
        else next.add(job.job_id);
        return next;
      });
      if (savedOnly && isSaved) setJobs((current) => current.filter((item) => item.job_id !== job.job_id));
    } catch (actionError) {
      setBookmarkError(actionError.message || 'Tidak dapat terhubung ke server.');
    } finally {
      setSavingJobId(null);
    }
  };

  return (
    <div className="space-y-6">
      <section className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6">
        <div>
          <h2 className="text-xl font-bold text-slate-900">
            {audience === 'admin'
              ? 'Pratinjau Dashboard Lowongan Mahasiswa'
              : savedOnly ? 'Lowongan Tersimpan' : 'Temukan Peluang Magang Impianmu'}
          </h2>
          <p className="text-sm text-slate-600">
            {audience === 'admin'
              ? 'Tampilan hanya-baca dari lowongan terbit yang dapat dilihat mahasiswa.'
              : savedOnly ? 'Daftar lowongan aktif yang Anda simpan untuk dilihat kembali.'
                : 'Lowongan yang telah diterbitkan admin tersedia di sini.'}
          </p>
        </div>
        <div className="flex flex-col gap-3 sm:flex-row">
          <div className="relative flex-1">
            <Search className="absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
            <input value={search} onChange={(event) => setSearch(event.target.value)} type="search" placeholder="Cari posisi, perusahaan, kategori, atau lokasi..." className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pl-10 pr-4 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
          </div>
          <select value={category} onChange={(event) => setCategory(event.target.value)} className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-2 text-xs font-medium text-slate-700">
            <option value="">Semua kategori</option>
            {categories.map((item) => <option key={item} value={item}>{item}</option>)}
          </select>
          <select value={workType} onChange={(event) => setWorkType(event.target.value)} className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-2 text-xs font-medium text-slate-700">
            <option value="">Semua tipe kerja</option>
            <option value="WFH">WFH</option>
            <option value="Hybrid">Hybrid</option>
            <option value="WFO">WFO</option>
          </select>
        </div>
      </section>

      {error && <p role="alert" className="rounded-xl bg-rose-50 p-3 text-sm text-rose-700">{error}</p>}
      {bookmarkError && <p role="alert" className="rounded-xl bg-rose-50 p-3 text-sm text-rose-700">{bookmarkError}</p>}
      {isLoading ? <p className="text-sm text-slate-500">Memuat lowongan...</p> : error ? null : visibleJobs.length === 0 ? (
        <p className="rounded-2xl border border-slate-200 bg-white p-5 text-sm text-slate-500">
          {savedOnly
            ? (jobs.length
              ? 'Lowongan tersimpan tidak ditemukan untuk kata kunci atau filter yang dipilih.'
              : 'Belum ada lowongan aktif yang tersimpan.')
            : (search.trim() || category || workType
              ? 'Lowongan tidak ditemukan. Ubah kata kunci atau filter bidang lalu coba lagi.'
              : 'Belum ada lowongan yang diterbitkan.')}
        </p>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {visibleJobs.map((job) => {
            const isBookmarked = bookmarkedIds.has(job.job_id);
            return (
              <article key={job.job_id} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:shadow-md">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="rounded-md bg-blue-50 px-2.5 py-1 text-xs font-semibold text-blue-700">{job.category_name}</span>
                  <DeadlineBadge deadline={job.deadline} status={job.status} />
                </div>
                <h3 className="mt-2 text-base font-bold text-slate-900">{job.title}</h3>
                <p className="text-xs text-slate-500">{job.company_name} • {job.location}</p>
                <p className="mt-3 line-clamp-3 whitespace-pre-wrap text-xs text-slate-600">{job.description}</p>
                <p className="mt-3 text-xs font-medium text-slate-500">Tipe: {job.work_type} • {job.duration} • Tenggat: {new Date(`${String(job.deadline).slice(0, 10)}T00:00:00`).toLocaleDateString('id-ID')}</p>
                <div className="mt-3 flex flex-wrap items-center gap-3">
                  <JobDetails job={job} triggerClassName="" />
                  <a href={job.application_link} target="_blank" rel="noopener noreferrer" className="inline-flex rounded-lg bg-blue-600 px-3 py-2 text-xs font-semibold text-white hover:bg-blue-700">
                    Buka Tautan Pendaftaran
                  </a>
                  {audience === 'student' && (
                    <button
                      type="button"
                      disabled={savingJobId === job.job_id}
                      onClick={() => toggleBookmark(job)}
                      aria-pressed={isBookmarked}
                      className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-semibold disabled:opacity-50 ${
                        isBookmarked ? 'border-blue-200 bg-blue-50 text-blue-700' : 'border-slate-300 text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      <Bookmark className="h-3.5 w-3.5" />
                      {savingJobId === job.job_id ? 'Menyimpan...' : isBookmarked ? 'Tersimpan' : 'Simpan'}
                    </button>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}

function StudentDashboard({ token }) {
  const [view, setView] = useState('catalog');
  return (
    <div className="space-y-5">
      <nav aria-label="Halaman mahasiswa" className="flex flex-wrap gap-2">
        <button
          type="button"
          aria-pressed={view === 'catalog'}
          onClick={() => setView('catalog')}
          className={`rounded-lg px-4 py-2 text-sm font-semibold transition ${
            view === 'catalog' ? 'bg-blue-600 text-white' : 'border border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
          }`}
        >
          Jelajahi Lowongan
        </button>
        <button
          type="button"
          aria-pressed={view === 'saved'}
          onClick={() => setView('saved')}
          className={`rounded-lg px-4 py-2 text-sm font-semibold transition ${
            view === 'saved' ? 'bg-blue-600 text-white' : 'border border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
          }`}
        >
          Lowongan Tersimpan
        </button>
      </nav>
      <PublishedJobsDashboard token={token} savedOnly={view === 'saved'} />
    </div>
  );
}

function DashboardShell() {
  const { user, token, logoutUser } = useAuth();
  const [currentPage, setCurrentPage] = useState('login');
  const [adminView, setAdminView] = useState('editor');

  // Jika belum login, tampilkan Login atau Register
  if (!user) {
    if (currentPage === 'register') {
      return <Register onNavigate={setCurrentPage} />;
    }
    return <Login onNavigate={setCurrentPage} />;
  }

  // Tampilan Berdasarkan Role setelah Login Berhasil
  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      {/* Navbar Global */}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 rounded-xl bg-blue-600 text-white flex items-center justify-center font-bold shadow-md shadow-blue-500/20">
              <Briefcase className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-base font-bold text-slate-900 leading-tight">Internship Sharing Board</h1>
              <p className="text-xs text-slate-500">Platform Lowongan Magang Terverifikasi</p>
            </div>
          </div>

          {/* User Profile & Logout */}
          <div className="flex items-center space-x-4">
            <div className="flex items-center space-x-2 bg-slate-100 py-1.5 px-3 rounded-full text-xs font-medium text-slate-700">
              {user.role === 'admin' && <ShieldCheck className="w-4 h-4 text-purple-600" />}
              {user.role === 'company' && <Building2 className="w-4 h-4 text-blue-600" />}
              {user.role === 'student' && <GraduationCap className="w-4 h-4 text-emerald-600" />}
              <span>{user.name}</span>
              <span className="bg-white px-2 py-0.5 rounded-full text-[10px] font-bold text-slate-600 uppercase border border-slate-200">
                {user.role}
              </span>
            </div>

            <button
              onClick={() => {
                logoutUser();
                setCurrentPage('login');
              }}
              className="inline-flex items-center text-xs font-semibold text-red-600 hover:text-red-700 p-2 rounded-lg hover:bg-red-50 transition"
              title="Keluar"
            >
              <LogOut className="w-4 h-4 mr-1" /> Keluar
            </button>
          </div>
        </div>
      </header>

      {/* Konten Utama Berdasarkan Role */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {user.role === 'admin' && (
          <div className="space-y-5">
            <nav aria-label="Halaman admin" className="flex flex-wrap gap-2">
              <button
                type="button"
                aria-pressed={adminView === 'editor'}
                onClick={() => setAdminView('editor')}
                className={`rounded-lg px-4 py-2 text-sm font-semibold transition ${
                  adminView === 'editor'
                    ? 'bg-blue-600 text-white'
                    : 'border border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
                }`}
              >
                Editor Admin (FR-03/FR-04)
              </button>
              <button
                type="button"
                aria-pressed={adminView === 'catalog'}
                onClick={() => setAdminView('catalog')}
                className={`rounded-lg px-4 py-2 text-sm font-semibold transition ${
                  adminView === 'catalog'
                    ? 'bg-blue-600 text-white'
                    : 'border border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
                }`}
              >
                Dashboard Mahasiswa (Pratinjau)
              </button>
            </nav>
            {adminView === 'editor'
              ? <AdminDashboard user={user} token={token} />
              : <PublishedJobsDashboard token={token} audience="admin" />}
          </div>
        )}

        {user.role === 'company' && <CompanyDashboard user={user} token={token} />}

        {user.role === 'student' && <StudentDashboard token={token} />}
      </main>
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <DashboardShell />
    </AuthProvider>
  );
}
