'use client';
import Image from 'next/image';
import Link from 'next/link';
import styles from './create.module.css';
import { useState } from 'react';

export default function Create() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

async function fetchCsrfToken(base) {
    // GET /api/auth/csrf returns { token: "..." }
    const r = await fetch(`${base}/api/auth/csrf`, {
      method: 'GET',
      credentials: 'include',
      headers: {
        'Accept': 'application/json'
      }
    });
    if (!r.ok) throw new Error('Failed to get CSRF token');
    const body = await r.json();
    return body.token;
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError(null);
    setLoading(true);

    const fullName = e.target.fullName.value;
    const email = e.target.email.value;
    const password = e.target.password.value;
    const confirm = e.target.confirmPassword.value;
    if (password !== confirm) {
      setError("Passwords do not match");
      setLoading(false);
      return;
    }

    try {
      const base = process.env.NEXT_PUBLIC_API_BASE ?? '';
      const csrfToken = await fetchCsrfToken(base);

      const res = await fetch(`${base}/api/auth/signup`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-XSRF-TOKEN': csrfToken
        },
        credentials: 'include', // important: accept & store session cookie
        body: JSON.stringify({ fullName, email, password })
      });
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error(body.error || 'Signup failed');
      }
      // successful: backend set session cookie; just navigate to dashboard
      window.location.href = '/dashboard';
    } catch (err) {
      setError(err.message || 'Error creating account');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className={styles.container1}>
      <div className={styles.wrappersign}>
        <div className={styles.contentSection}>
          <div className={styles.textContent}>
            <h1 className={styles.title}>Join <span className={styles.brand}>TeamTasker</span></h1>
            <p className={styles.subtitle}>Collaborate, manage projects, and reach new productivity peaks with your team.</p>
            <ul className={styles.features}>
              <li><span className={styles.checkmark}>✓</span> Task management made simple</li>
              <li><span className={styles.checkmark}>✓</span> Real-time team collaboration</li>
              <li><span className={styles.checkmark}>✓</span> Track progress with intuitive dashboards</li>
              <li><span className={styles.checkmark}>✓</span> File sharing and communication tools</li>
            </ul>
          </div>
          <div className={styles.imageContainer}>
            <Image src="https://images.unsplash.com/photo-1579389083078-4e7018379f7e?auto=format&fit=crop&w=1000&q=80" alt="Team collaboration" fill className={styles.image} priority />
            <div className={styles.imageOverlay}></div>
          </div>
        </div>

        <div className={styles.formSection}>
          <div className={styles.formContainer}>
            <div className={styles.formHeader}>
              <h2 className={styles.formTitle}>Create Your Account</h2>
              <p className={styles.formSubtitle}>Start your journey with us today</p>
            </div>
            <form className={styles.form} onSubmit={handleSubmit}>
              <div className={styles.formGroup}>
                <label htmlFor="fullName" className={styles.label}>Full Name</label>
                <input type="text" id="fullName" name="fullName" className={styles.input} placeholder="Enter your full name" required />
              </div>
              <div className={styles.formGroup}>
                <label htmlFor="email" className={styles.label}>Email Address</label>
                <input type="email" id="email" name="email" className={styles.input} placeholder="Enter your email" required />
              </div>
              <div className={styles.formGroup}>
                <label htmlFor="password" className={styles.label}>Password</label>
                <input type="password" id="password" name="password" className={styles.input} placeholder="Create a strong password" minLength={8} required />
              </div>
              <div className={styles.formGroup}>
                <label htmlFor="confirmPassword" className={styles.label}>Confirm Password</label>
                <input type="password" id="confirmPassword" name="confirmPassword" className={styles.input} placeholder="Confirm your password" required />
              </div>
              <div className={styles.terms}>
                <input type="checkbox" id="terms" className={styles.checkbox} required />
                <label htmlFor="terms" className={styles.termsLabel}>I agree to the <Link href="/terms" className={styles.termsLink}>Terms</Link> and <Link href="/privacy" className={styles.termsLink}>Privacy</Link></label>
              </div>
              <button type="submit" className={styles.submitButton} disabled={loading}>
                <span>{loading ? 'Creating...' : 'Create Account'}</span>
              </button>
            </form>
            {error && <p style={{color:'red'}}>{error}</p>}
            <div className={styles.divider}><span>Or continue with</span></div>
            <div className={styles.socialButtons}>
              <button type="button" className={styles.socialButton}>Google</button>
            </div>
            <p className={styles.loginRedirect}>Already have an account? <Link href="/login" className={styles.loginLink}>Log in</Link></p>
          </div>
        </div>
      </div>
    </div>
  );
}
