const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

export const api = {
  login: async (email, password, role) => {
    const response = await fetch(`${API_BASE_URL}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password, role }),
    });
    return response.json();
  },

  registerStudent: async (name, email, password) => {
    const response = await fetch(`${API_BASE_URL}/auth/register-student`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, email, password }),
    });
    return response.json();
  },

  registerCompany: async (company_name, company_email, password) => {
    const response = await fetch(`${API_BASE_URL}/auth/register-company`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ company_name, company_email, password }),
    });
    return response.json();
  },

  getMe: async (token) => {
    const response = await fetch(`${API_BASE_URL}/auth/me`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    return response.json();
  },

  getMyJobs: async (token) => {
    const response = await fetch(`${API_BASE_URL}/jobs/mine`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    return response.json();
  },

  createJob: async (token, job) => {
    const response = await fetch(`${API_BASE_URL}/jobs`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(job),
    });
    return response.json();
  },

  getAdminPendingJobs: async (token) => {
    const response = await fetch(`${API_BASE_URL}/admin/jobs/pending`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    return response.json();
  },

  getAdminApprovedJobs: async (token) => {
    const response = await fetch(`${API_BASE_URL}/admin/jobs/approved`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    return response.json();
  },

  getAdminDecidedJobs: async (token) => {
    const response = await fetch(`${API_BASE_URL}/admin/jobs/decided`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    return response.json();
  },

  getAdminClosedJobs: async (token) => {
    const response = await fetch(`${API_BASE_URL}/admin/jobs/closed`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    return response.json();
  },

  deleteAdminPendingPublicJob: async (token, jobId) => {
    const response = await fetch(`${API_BASE_URL}/admin/jobs/public/${jobId}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` },
    });
    return response.json();
  },

  verifyJob: async (token, jobId, status, note) => {
    const response = await fetch(`${API_BASE_URL}/admin/jobs/${jobId}/verification`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ status, note }),
    });
    return response.json();
  },

  cancelJobDecision: async (token, jobId) => {
    const response = await fetch(`${API_BASE_URL}/admin/jobs/${jobId}/verification/cancel`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
    });
    return response.json();
  },

  publishApprovedJob: async (token, jobId) => {
    const response = await fetch(`${API_BASE_URL}/admin/jobs/${jobId}/publish`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
    });
    return response.json();
  },

  publishAdminPendingJob: async (token, jobId) => {
    const response = await fetch(`${API_BASE_URL}/admin/jobs/${jobId}/publish-public`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
    });
    return response.json();
  },

  createPublicJob: async (token, job) => {
    const response = await fetch(`${API_BASE_URL}/admin/jobs/public`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(job),
    });
    return response.json();
  },

  getPublishedJobs: async (token, filters = {}) => {
    const params = new URLSearchParams();
    Object.entries(filters).forEach(([key, value]) => {
      if (value) params.set(key, value);
    });
    const query = params.toString();
    const response = await fetch(`${API_BASE_URL}/jobs/published${query ? `?${query}` : ''}`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    return response.json();
  },

  getBookmarks: async (token) => {
    const response = await fetch(`${API_BASE_URL}/bookmarks`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    return response.json();
  },

  saveBookmark: async (token, jobId) => {
    const response = await fetch(`${API_BASE_URL}/bookmarks/${jobId}`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
    });
    return response.json();
  },

  deleteBookmark: async (token, jobId) => {
    const response = await fetch(`${API_BASE_URL}/bookmarks/${jobId}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` },
    });
    return response.json();
  },
};
