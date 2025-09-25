'use client';
import { useEffect, useState, useRef } from 'react';
import styles from './task.module.css';

export default function TaskEditorPage() {
  const [loading, setLoading] = useState(true);
  const [menuOpen, setMenuOpen] = useState(false);

  // tasks dropdown
  const [tasks, setTasks] = useState([]);
  const [selectedTaskId, setSelectedTaskId] = useState(null);
  const [taskForm, setTaskForm] = useState({
    title: '',
    dueDate: '',
    priority: 'medium',
    type: 'personal',
    team: '',
    status: 'TODO'
  });

  // CSRF
  const [csrfToken, setCsrfToken] = useState(null);

  // success/error box
  const [msgMounted, setMsgMounted] = useState(false);
  const [msgVisible, setMsgVisible] = useState(false);
  const [msgText, setMsgText] = useState('');
  const [msgVariant, setMsgVariant] = useState('success'); // success | error
  const msgTimers = useRef({ hide: null, unmount: null, showDelay: null });

  useEffect(() => {
    const ac = new AbortController();

    async function checkAuth() {
      try {
        const base = process.env.NEXT_PUBLIC_API_BASE ?? '';
        const res = await fetch(`${base}/api/user/me`, {
          method: 'GET',
          credentials: 'include',
          signal: ac.signal
        });

        if (!res.ok) {
          window.location.href = '/login';
          return;
        }
        setLoading(false);
      } catch (err) {
        if (err.name === 'AbortError') return;
        console.error('Auth check failed:', err);
        window.location.href = '/login';
      }
    }

    checkAuth();
    return () => ac.abort();
  }, []);

  // get CSRF token
  useEffect(() => {
    const ac = new AbortController();
    const getCookie = (name) => {
      const v = `; ${document.cookie}`;
      const parts = v.split(`; ${name}=`);
      if (parts.length === 2) return parts.pop().split(';').shift();
      return null;
    };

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
        // fallback
      }
      const cookieToken = getCookie('XSRF-TOKEN');
      if (cookieToken) setCsrfToken(cookieToken);
    })();

    return () => ac.abort();
  }, []);

  // fetch tasks for user (from new API)
  useEffect(() => {
    const ac = new AbortController();
    (async () => {
      try {
        const base = process.env.NEXT_PUBLIC_API_BASE ?? '';
        const res = await fetch(`${base}/api/tasks/manage/my`, {
          method: 'GET',
          credentials: 'include',
          signal: ac.signal
        });

        if (!res.ok) {
          if (res.status === 401) window.location.href = '/login';
          return;
        }
        const arr = await res.json();
        setTasks(Array.isArray(arr) ? arr : []);
      } catch (err) {
        if (err.name === 'AbortError') return;
        console.error('Failed to load tasks', err);
      }
    })();

    return () => ac.abort();
  }, []);

  // when user picks a task, populate form
  useEffect(() => {
    if (!selectedTaskId) {
      setTaskForm({
        title: '',
        dueDate: '',
        priority: 'medium',
        type: 'personal',
        team: '',
        status: 'TODO'
      });
      return;
    }
    const t = tasks.find(x => Number(x.id) === Number(selectedTaskId));
    if (t) {
      setTaskForm({
        title: t.title || '',
        dueDate: t.dueDate || '',
        priority: t.priority || 'medium',
        type: t.type || 'personal',
        team: t.team || '',
        status: t.status || 'TODO'
      });
    }
  }, [selectedTaskId, tasks]);

  // helper: show success/error message
  const showMessage = (text, variant = 'success') => {
    clearTimeout(msgTimers.current.showDelay);
    clearTimeout(msgTimers.current.hide);
    clearTimeout(msgTimers.current.unmount);

    setMsgText(text);
    setMsgVariant(variant);
    setMsgMounted(true);

    msgTimers.current.showDelay = setTimeout(() => {
      setMsgVisible(true);
      msgTimers.current.hide = setTimeout(() => {
        setMsgVisible(false);
        msgTimers.current.unmount = setTimeout(() => setMsgMounted(false), 300);
      }, 4000);
    }, 16);
  };

  // update task handler
  const handleUpdate = async (e) => {
    e.preventDefault();
    if (!selectedTaskId) {
      showMessage('Please select a task first', 'error');
      return;
    }
    try {
      const base = process.env.NEXT_PUBLIC_API_BASE ?? '';
      const payload = {
        title: taskForm.title,
        dueDate: taskForm.dueDate ?? null,
        priority: taskForm.priority,
        type: taskForm.type,
        team: taskForm.team
      };
      const res = await fetch(`${base}/api/tasks/manage/${selectedTaskId}`, {
        method: 'PUT',
        credentials: 'include',
        headers: {
          'Content-Type': 'application/json',
          ...(csrfToken ? { 'X-XSRF-TOKEN': csrfToken } : {})
        },
        body: JSON.stringify(payload)
      });
      if (!res.ok) {
        const txt = await res.text();
        showMessage(`Update failed: ${txt}`, 'error');
        return;
      }
      const updated = await res.json();
      // refresh tasks list locally
      setTasks(prev => prev.map(t => t.id === updated.id ? updated : t));
      showMessage('Task updated', 'success');
    } catch (err) {
      console.error('Update error', err);
      showMessage('Update failed (network error)', 'error');
    }
  };

  // delete handler
  const handleDelete = async () => {
    if (!selectedTaskId) {
      showMessage('Please select a task first', 'error');
      return;
    }
    try {
      const base = process.env.NEXT_PUBLIC_API_BASE ?? '';
      const res = await fetch(`${base}/api/tasks/manage/${selectedTaskId}`, {
        method: 'DELETE',
        credentials: 'include',
        headers: {
          ...(csrfToken ? { 'X-XSRF-TOKEN': csrfToken } : {})
        }
      });
      if (!res.ok) {
        const txt = await res.text();
        showMessage(`Delete failed: ${txt}`, 'error');
        return;
      }
      // remove locally and clear selection
      setTasks(prev => prev.filter(t => t.id !== selectedTaskId));
      setSelectedTaskId(null);
      showMessage('Task deleted', 'success');
    } catch (err) {
      console.error('Delete error', err);
      showMessage('Delete failed (network error)', 'error');
    }
  };

  // change status: TODO | IN_PROGRESS | DONE
  const changeStatus = async (status) => {
    if (!selectedTaskId) {
      showMessage('Please select a task first', 'error');
      return;
    }
    try {
      const base = process.env.NEXT_PUBLIC_API_BASE ?? '';
      const res = await fetch(`${base}/api/tasks/manage/${selectedTaskId}/status`, {
        method: 'POST',
        credentials: 'include',
        headers: {
          'Content-Type': 'application/json',
          ...(csrfToken ? { 'X-XSRF-TOKEN': csrfToken } : {})
        },
        body: JSON.stringify({ status })
      });
      if (!res.ok) {
        const txt = await res.text();
        showMessage(`Status change failed: ${txt}`, 'error');
        return;
      }
      const updated = await res.json();
      setTasks(prev => prev.map(t => t.id === updated.id ? updated : t));
      setTaskForm(prev => ({ ...prev, status: updated.status }));
      showMessage(`Status updated: ${updated.status}`, 'success');
    } catch (err) {
      console.error('Status change error', err);
      showMessage('Status change failed (network error)', 'error');
    }
  };

  if (loading) return null;

  return (
    <div className={styles.wrappertask}>
      <nav className={styles.navbar}>
        <div className={styles.navContainer}>
          <div className={styles.brand}><h2>TeamTasker</h2></div>
          <div className={`${styles.navLinks} ${menuOpen ? styles.navLinksOpen : ''}`}>
            <a href="/dashboard">Dashboard</a>
            <a href="/team">Teams</a>
            <a href="/profile">Profile</a>
            <a href="/logout">Logout</a>
            <button className={styles.closeMenuBtn} onClick={() => setMenuOpen(false)} aria-label="Close menu">&times;</button>
          </div>
          <button className={styles.hamburger} onClick={() => setMenuOpen(p => !p)} aria-label="Toggle menu">
            <span /><span /><span />
          </button>
        </div>
      </nav>

      <main className={styles.main}>
        <header className={styles.header}>
          <h1>Edit Your Tasks</h1>
          <p>Select one of your tasks from the dropdown to edit, delete or change status.</p>
        </header>

        <section className={styles.editorCard}>
          <div className={styles.row}>
            <label htmlFor="taskSelect">Your Tasks</label>
            <select id="taskSelect" value={selectedTaskId ?? ''} onChange={(e) => setSelectedTaskId(e.target.value ? Number(e.target.value) : null)}>
              <option value="">-- choose a task --</option>
              {tasks.map(t => (
                <option key={t.id} value={t.id}>
                  {t.title} {t.dueDate ? `• ${t.dueDate}` : ''} {t.status ? `(${t.status})` : ''}
                </option>
              ))}
            </select>
          </div>

          <form className={styles.form} onSubmit={handleUpdate}>
            <div className={styles.row}>
              <label>Title</label>
              <input value={taskForm.title} onChange={(e) => setTaskForm(prev => ({ ...prev, title: e.target.value }))} />
            </div>

            <div className={styles.row}>
              <label>Due Date</label>
              <input type="date" value={taskForm.dueDate || ''} onChange={(e) => setTaskForm(prev => ({ ...prev, dueDate: e.target.value }))} />
            </div>

            <div className={styles.row}>
              <label>Priority</label>
              <select value={taskForm.priority} onChange={(e) => setTaskForm(prev => ({ ...prev, priority: e.target.value }))}>
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
              </select>
            </div>

            <div className={styles.row}>
              <label>Type</label>
              <select value={taskForm.type} onChange={(e) => setTaskForm(prev => ({ ...prev, type: e.target.value }))}>
                <option value="personal">Personal</option>
                <option value="team">Team</option>
              </select>
            </div>

            <div className={styles.row}>
              <label>Team</label>
              <input value={taskForm.team || ''} onChange={(e) => setTaskForm(prev => ({ ...prev, team: e.target.value }))} placeholder="Optional team name" />
            </div>

            <div className={styles.row}>
              <label>Status</label>
              <div className={styles.statusRow}>
                <span className={styles.statusLabel}>{taskForm.status}</span>
                <div className={styles.statusButtons}>
                  <button type="button" onClick={() => changeStatus('IN_PROGRESS')}>Mark In Progress</button>
                  <button type="button" onClick={() => changeStatus('DONE')}>Mark Done</button>
                </div>
              </div>
            </div>

            <div className={styles.actions}>
              <button type="submit" className={styles.primary}>Save changes</button>
              <button type="button" className={styles.danger} onClick={handleDelete}>Delete Task</button>
            </div>
          </form>
        </section>
      </main>

      {/* message box */}
      {msgMounted && (
        <div className={`${styles.msgBox} ${msgVisible ? styles.msgVisible : ''} ${msgVariant === 'error' ? styles.msgError : ''}`}>
          {msgVariant === 'success' ? '✅' : '⚠️'} {msgText}
        </div>
      )}
    </div>
  );
}
