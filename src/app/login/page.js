'use client';
import Image from 'next/image';
import Link from 'next/link';
import styles from './login.module.css';
import { useState } from 'react';

export default function Login() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

async function fetchCsrfToken(base) {
    const r = await fetch(`${base}/api/auth/csrf`, {
      method: 'GET',
      credentials: 'include',
      headers: { 'Accept': 'application/json' }
    });
    if (!r.ok) throw new Error('Failed to get CSRF token');
    const body = await r.json();
    return body.token;
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    const email = e.target.email.value;
    const password = e.target.password.value;

    try {
      const base = process.env.NEXT_PUBLIC_API_BASE ?? '';
      const csrfToken = await fetchCsrfToken(base);

      const res = await fetch(`${base}/api/auth/login`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-XSRF-TOKEN': csrfToken
        },
        credentials: 'include',
        body: JSON.stringify({ email, password })
      });
      if (!res.ok) {
        const body = await res.json().catch(()=>({}));
        throw new Error(body.error || 'Login failed');
      }
      // backend sets session cookie; redirect to dashboard
      window.location.href = '/dashboard';
    } catch (err) {
      setError(err.message || 'Error logging in');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className={styles.container2}>
      <div className={styles.wrappersign2}>
        <div className={styles.contentSection}>
          <div className={styles.textContent}>
            <h1 className={styles.title}>Welcome Back to <span className={styles.brand}>TeamTasker</span></h1>
            <p className={styles.subtitle}>Log in to continue collaborating, managing tasks, and reaching new productivity heights.</p>
            <ul className={styles.features}>
              <li><span className={styles.checkmark}>✓</span> Stay connected with your team</li>
              <li><span className={styles.checkmark}>✓</span> Access all your projects instantly</li>
              <li><span className={styles.checkmark}>✓</span> Pick up where you left off</li>
            </ul>
          </div>
          <div className={styles.imageContainer}>
            <Image src="https://images.unsplash.com/photo-1521737604893-d14cc237f11d?auto=format&fit=crop&w=1000&q=80" alt="Login workspace" fill className={styles.image} priority />
            <div className={styles.imageOverlay}></div>
          </div>
        </div>

        <div className={styles.formSection}>
          <div className={styles.formContainer}>
            <div className={styles.formHeader}>
              <h2 className={styles.formTitle}>Log In to Your Account</h2>
              <p className={styles.formSubtitle}>Access your projects and collaborate instantly</p>
            </div>
            <form className={styles.form} onSubmit={handleSubmit}>
              <div className={styles.formGroup}>
                <label htmlFor="email" className={styles.label}>Email Address</label>
                <input type="email" id="email" name="email" className={styles.input} placeholder="Enter your email" required />
              </div>
              <div className={styles.formGroup}>
                <label htmlFor="password" className={styles.label}>Password</label>
                <input type="password" id="password" name="password" className={styles.input} placeholder="Enter your password" required />
              </div>
              <div className={styles.formExtras}>
                <div className={styles.rememberMe}>
                  <input type="checkbox" id="remember" className={styles.checkbox} />
                  <label htmlFor="remember" className={styles.rememberLabel}>Remember me</label>
                </div>
                <Link href="/forgot-password" className={styles.forgotLink}>Forgot password?</Link>
              </div>
              <button type="submit" className={styles.submitButton} disabled={loading}>
                <span>{loading ? 'Logging in...' : 'Log In'}</span>
              </button>
            </form>
            {error && <p style={{color:'red'}}>{error}</p>}
            <div className={styles.divider}><span>Or continue with</span></div>
            <div className={styles.socialButtons}>
              <button type="button" className={styles.socialButton}>Google</button>
            </div>
            <p className={styles.registerRedirect}>Don’t have an account? <Link href="/create" className={styles.registerLink}>Create one</Link></p>
          </div>
        </div>
      </div>
    </div>
  );
}
