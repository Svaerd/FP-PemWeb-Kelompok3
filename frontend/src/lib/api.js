const STORAGE_KEY = 'cfc_active_user';

export function getStoredUser() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function setStoredUser(user) {
  if (user) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(user));
  } else {
    localStorage.removeItem(STORAGE_KEY);
  }
}

export class ApiError extends Error {
  constructor(status, message, errors = {}) {
    super(message);
    this.status = status;
    this.errors = errors;
  }
}

export async function apiFetch(path, options = {}) {
  const activeUser = getStoredUser();
  const headers = {
    'Content-Type': 'application/json',
    ...options.headers,
  };

  if (activeUser) {
    headers['X-User-Id'] = String(activeUser.id);
    headers['X-Role'] = activeUser.role;
  }

  const res = await fetch(path, {
    ...options,
    headers,
    body: options.body && typeof options.body !== 'string'
      ? JSON.stringify(options.body)
      : options.body,
  });

  const payload = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new ApiError(
      res.status,
      payload.message || `Request gagal (${res.status})`,
      payload.errors || {}
    );
  }

  return payload;
}
