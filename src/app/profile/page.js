'use client';

import { useState, useRef, useEffect } from 'react';
import styles from './profile.module.css';

export default function Profile() {
  // keep hooks in a stable order so React won't complain
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [formData, setFormData] = useState({
    name: 'John Doe',
    currentPassword: '',
    newPassword: '',
    confirmPassword: ''
  });

  const [sessionInfo, setSessionInfo] = useState({
    lastLogin: new Date(Date.now() - 2 * 60 * 60 * 1000).toLocaleString(),
    sessionExpiry: new Date(Date.now() + 24 * 60 * 60 * 1000).toLocaleString()
  });

  const [message, setMessage] = useState('');
  const [isVisible, setIsVisible] = useState(false);
  const sectionRefs = useRef([]);
  const [csrfToken, setCsrfToken] = useState(null);
  const [successBoxVisible, setSuccessBoxVisible] = useState(false);

  // Helper: read cookie value
  const getCookie = (name) => {
    const v = `; ${document.cookie}`;
    const parts = v.split(`; ${name}=`);
    if (parts.length === 2) return parts.pop().split(';').shift();
    return null;
  };

  // AUTH CHECK & load profile - declared unconditionally (same pattern as TeamPage)
  useEffect(() => {
    const ac = new AbortController();

    async function checkAuthAndLoad() {
      try {
        const base = process.env.NEXT_PUBLIC_API_BASE ?? '';
        const res = await fetch(`${base}/api/user/profile`, {
          method: 'GET',
          credentials: 'include',
          signal: ac.signal,
        });

        if (!res.ok) {
          // not authenticated -> redirect
          window.location.href = '/login';
          return;
        }

        const data = await res.json();

        // populate form/session info if backend returns them
        if (data?.name) {
          setFormData(prev => ({ ...prev, name: data.name }));
        }
        if (data?.lastLogin || data?.sessionExpiry) {
          setSessionInfo(prev => ({
            lastLogin: data.lastLogin ? new Date(data.lastLogin).toLocaleString() : prev.lastLogin,
            sessionExpiry: data.sessionExpiry ? new Date(data.sessionExpiry).toLocaleString() : prev.sessionExpiry,
          }));
        }

        setLoading(false);
      } catch (err) {
        if (err?.name === 'AbortError') return;
        console.error('Auth check failed:', err);
        window.location.href = '/login';
      }
    }

    checkAuthAndLoad();

    return () => ac.abort();
  }, []);

  // fetch CSRF token on mount (uses /api/auth/csrf or cookie fallback)
  useEffect(() => {
    const ac = new AbortController();

    (async () => {
      try {
        const base = process.env.NEXT_PUBLIC_API_BASE ?? '';
        const res = await fetch(`${base}/api/auth/csrf`, {
          method: 'GET',
          credentials: 'include',
          signal: ac.signal
        });
        if (res.ok) {
          const json = await res.json();
          if (json && json.token) {
            setCsrfToken(json.token);
            return;
          }
        }
      } catch (err) {
        // ignore - fallback to cookie
      }

      // fallback: read XSRF-TOKEN cookie set by CookieCsrfTokenRepository
      const cookieToken = getCookie('XSRF-TOKEN');
      if (cookieToken) setCsrfToken(cookieToken);
    })();

    return () => ac.abort();
  }, []);

  // Intersection Observer effect - always declared but guarded by `loading`
  useEffect(() => {
    if (loading) return; // guard logic only

    setIsVisible(true);

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add(styles.visible);
          }
        });
      },
      { threshold: 0.1 }
    );

    sectionRefs.current.forEach((ref) => {
      if (ref) observer.observe(ref);
    });

    return () => observer.disconnect();
  }, [loading]);

  // keep page invisible until auth confirmed (early return AFTER hooks)
  if (loading) return null;

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: value
    }));
  };

  const handleUpdateInfo = async (e) => {
    e.preventDefault();

    // client-side validation
    if (formData.newPassword && formData.newPassword !== formData.confirmPassword) {
      setMessage('New passwords do not match!');
      setTimeout(() => setMessage(''), 4000);
      return;
    }

    setSaving(true);
    setMessage('');

    try {
      const base = process.env.NEXT_PUBLIC_API_BASE ?? '';
      const headers = {
        'Content-Type': 'application/json'
      };
      if (csrfToken) headers['X-XSRF-TOKEN'] = csrfToken;

      const res = await fetch(`${base}/api/user/profile`, {
        method: 'PATCH',
        credentials: 'include',
        headers,
        body: JSON.stringify({
          name: formData.name,
          currentPassword: formData.currentPassword || undefined,
          newPassword: formData.newPassword || undefined
        })
      });

      if (!res.ok) {
        let errMsg = 'Failed to update profile.';
        try {
          const errJson = await res.json();
          if (errJson?.message) errMsg = errJson.message;
        } catch (_) { /* ignore parse errors */ }

        setMessage(errMsg);
        setSaving(false);
        setTimeout(() => setMessage(''), 5000);
        return;
      }

      const updated = await res.json();

      setMessage('Profile updated successfully!');
      setSuccessBoxVisible(true);
      setTimeout(() => setSuccessBoxVisible(false), 2500);

      setFormData((prev) => ({
        ...prev,
        currentPassword: '',
        newPassword: '',
        confirmPassword: '',
        name: updated?.name ?? prev.name
      }));

      if (updated?.lastLogin || updated?.sessionExpiry) {
        setSessionInfo((prev) => ({
          lastLogin: updated.lastLogin ? new Date(updated.lastLogin).toLocaleString() : prev.lastLogin,
          sessionExpiry: updated.sessionExpiry ? new Date(updated.sessionExpiry).toLocaleString() : prev.sessionExpiry,
        }));
      }

      setSaving(false);
      setTimeout(() => setMessage(''), 3000);
    } catch (err) {
      console.error('Update failed:', err);
      setMessage('Unexpected error while updating profile.');
      setSaving(false);
      setTimeout(() => setMessage(''), 4000);
    }
  };

  const handleLogout = async () => {
    try {
      const base = process.env.NEXT_PUBLIC_API_BASE ?? '';
      await fetch(`${base}/api/auth/logout`, {
        method: 'POST',
        credentials: 'include'
      });
    } catch (err) {
      // ignore errors and continue redirecting
      console.warn('Logout request failed, proceeding to redirect', err);
    } finally {
      window.location.href = '/logout';
    }
  };

  return (
    <div className={`${styles.profile} ${isVisible ? styles.visible : ''}`}>
      <div className={styles.backgroundArt}>
        <div className={styles.art1}></div>
        <div className={styles.art2}></div>
        <div className={styles.art3}></div>
      </div>

      <div className={styles.container}>
        <div className={`${styles.header} ${styles.slideIn}`}>
          <div className={styles.avatar}>
            <div className={styles.avatarImage}>
              {formData.name.split(' ').map(n => n[0]).join('')}
            </div>
            <div className={styles.avatarGlow}></div>
          </div>
          <h1>Profile Settings</h1>
          <p>Manage your account information and preferences</p>
          <div className={styles.headerDecoration}></div>
        </div>

        <div className={styles.content}>
          {message && (
            <div className={`${styles.successMessage} ${styles.fadeIn}`}>
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                <path d="M20 6L9 17L4 12" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
              </svg>
              {message}
            </div>
          )}

          {/* Temporary inline success box overlay */}
          {successBoxVisible && (
            <div style={{
              position: 'fixed',
              right: '1.5rem',
              top: '1.5rem',
              background: '#22c55e',
              color: '#fff',
              padding: '0.75rem 1rem',
              borderRadius: '8px',
              boxShadow: '0 10px 30px rgba(0,0,0,0.12)',
              zIndex: 9999,
              display: 'flex',
              gap: '0.5rem',
              alignItems: 'center'
            }}>
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden>
                <path d="M20 6L9 17l-5-5" stroke="white" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"/>
              </svg>
              <span>Profile updated</span>
            </div>
          )}

          <div
            ref={el => sectionRefs.current[0] = el}
            className={`${styles.section} ${styles.cardHover}`}
          >
            <div className={styles.sectionHeader}>
              <h2>
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                  <path d="M12 12C14.2091 12 16 10.2091 16 8C16 5.79086 14.2091 4 12 4C9.79086 4 8 5.79086 8 8C8 10.2091 9.79086 12 12 12Z" stroke="currentColor" strokeWidth="1.5"/>
                  <path d="M6 20V18C6 15.7909 7.79086 14 10 14H14C16.2091 14 18 15.7909 18 18V20" stroke="currentColor" strokeWidth="1.5"/>
                </svg>
                Update Account Information
              </h2>
              <div className={styles.sectionIndicator}></div>
            </div>

            <form onSubmit={handleUpdateInfo}>
              <div className={styles.formGroup}>
                <label htmlFor="name">
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                    <path d="M20 21V19C20 16.7909 18.2091 15 16 15H8C5.79086 15 4 16.7909 4 19V21" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
                    <path d="M12 11C14.2091 11 16 9.20914 16 7C16 4.79086 14.2091 3 12 3C9.79086 3 8 4.79086 8 7C8 9.20914 9.79086 11 12 11Z" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
                  </svg>
                  Full Name
                </label>
                <input
                  type="text"
                  id="name"
                  name="name"
                  value={formData.name}
                  onChange={handleInputChange}
                  placeholder="Enter your full name"
                />
              </div>

              <div className={styles.formGroup}>
                <label htmlFor="currentPassword">
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                    <path d="M12 15V17M6 9V7C6 4.79086 7.79086 3 10 3H14C16.2091 3 18 4.79086 18 7V9M5 21H19C20.1046 21 21 20.1046 21 19V11C21 9.89543 20.1046 9 19 9H5C3.89543 9 3 9.89543 3 11V19C3 20.1046 3.89543 21 5 21Z" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
                  </svg>
                  Current Password
                </label>
                <input
                  type="password"
                  id="currentPassword"
                  name="currentPassword"
                  value={formData.currentPassword}
                  onChange={handleInputChange}
                  placeholder="Enter current password"
                />
              </div>

              <div className={styles.formRow}>
                <div className={styles.formGroup}>
                  <label htmlFor="newPassword">New Password</label>
                  <input
                    type="password"
                    id="newPassword"
                    name="newPassword"
                    value={formData.newPassword}
                    onChange={handleInputChange}
                    placeholder="Enter new password"
                  />
                </div>

                <div className={styles.formGroup}>
                  <label htmlFor="confirmPassword">Confirm New Password</label>
                  <input
                    type="password"
                    id="confirmPassword"
                    name="confirmPassword"
                    value={formData.confirmPassword}
                    onChange={handleInputChange}
                    placeholder="Confirm new password"
                  />
                </div>
              </div>

              <button type="submit" className={styles.button} disabled={saving}>
                <span>{saving ? 'Saving...' : 'Update Profile'}</span>
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                  <path d="M20 6L9 17L4 12" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                </svg>
              </button>
            </form>
          </div>

          <div
            ref={el => sectionRefs.current[1] = el}
            className={`${styles.section} ${styles.cardHover}`}
          >
            <div className={styles.sectionHeader}>
              <h2>
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                  <path d="M12 8V12L15 15M21 12C21 16.9706 16.9706 21 12 21C7.02944 21 3 16.9706 3 12C3 7.02944 7.02944 3 12 3C16.9706 3 21 7.02944 21 12Z" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                </svg>
                Session Information
              </h2>
              <div className={styles.sectionIndicator}></div>
            </div>

            <div className={styles.sessionInfo}>
              <div className={styles.sessionItem}>
                <div className={styles.sessionIcon}>
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                    <path d="M12 8V12L15 15M21 12C21 16.9706 16.9706 21 12 21C7.02944 21 3 16.9706 3 12C3 7.02944 7.02944 3 12 3C16.9706 3 21 7.02944 21 12Z" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                  </svg>
                </div>
                <div className={styles.sessionText}>
                  <strong>Last Login</strong>
                  <span>{sessionInfo.lastLogin}</span>
                </div>
              </div>

              <div className={styles.sessionItem}>
                <div className={styles.sessionIcon}>
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                    <path d="M12 8V12L15 15M20 12C20 16.4183 16.4183 20 12 20C7.58172 20 4 16.4183 4 12C4 7.58172 7.58172 4 12 4C16.4183 4 20 7.58172 20 12Z" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                  </svg>
                </div>
                <div className={styles.sessionText}>
                  <strong>Session Expires</strong>
                  <span>{sessionInfo.sessionExpiry}</span>
                </div>
              </div>
            </div>
          </div>

          <div className={styles.actions}>
            <button
              className={`${styles.button} ${styles.buttonDanger}`}
              onClick={handleLogout}
            >
              <span>Logout</span>
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                <path d="M9 21H5C4.46957 21 3.96086 20.7893 3.58579 20.4142C3.21071 20.0391 3 19.5304 3 19V5C3 4.46957 3.21071 3.96086 3.58579 3.58579C3.96086 3.21071 4.46957 3 5 3H9M16 17L21 12M21 12L16 7M21 12H9" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
              </svg>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
