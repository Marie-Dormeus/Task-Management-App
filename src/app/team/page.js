'use client';
import { useState, useEffect } from 'react';
import styles from './team.module.css';

export default function TeamPage() {
  // --- Hooks (always declared, in fixed order) ---
  const [loading, setLoading] = useState(true);

  const [menuOpen, setMenuOpen] = useState(false);
  const [activeSection, setActiveSection] = useState('members');

  // invite email for invites form
  const [inviteEmail, setInviteEmail] = useState('');

  // New: form team state (declare here so hooks order never changes)
  const [teamName, setTeamName] = useState('');
  const [teamDesc, setTeamDesc] = useState('');
  const [teamVisibility, setTeamVisibility] = useState('private');
  const [creating, setCreating] = useState(false);

  // data loaded from backend
  const [teams, setTeams] = useState([]); // teams created by session user (with members)
  const [selectedTeamId, setSelectedTeamId] = useState(null); // used to pick which team to view/invite into
  const [sharedTasks, setSharedTasks] = useState([]); // tasks returned by /api/teams/shared-tasks
  const [pendingInvites, setPendingInvites] = useState([]); // invites for session user

  // csrf token
  const [csrfToken, setCsrfToken] = useState(null);

  const toggleMenu = () => {
    setMenuOpen(!menuOpen);
  };

  // --------------------
  // Toast system (success / error)
  // --------------------
  const [toasts, setToasts] = useState([]); // { id, type: 'success'|'error', message }

  const showToast = (type, message, ttl = 4000) => {
    const id = Date.now() + Math.random();
    setToasts((prev) => [{ id, type, message }, ...prev]);
    // auto remove
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, ttl);
  };

  const removeToast = (id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  };

  // --------------------
  // Confirm modal system (all "confirm" interactions use this modal, not native confirm)
  // --------------------
  const [confirmState, setConfirmState] = useState({
    open: false,
    title: '',
    message: '',
    onConfirm: null,
  });

  const openConfirm = ({ title = 'Confirm', message = '', onConfirm = null }) => {
    setConfirmState({
      open: true,
      title,
      message,
      onConfirm,
    });
  };

  const closeConfirm = () => {
    setConfirmState({ open: false, title: '', message: '', onConfirm: null });
  };

  const handleConfirm = async () => {
    const cb = confirmState.onConfirm;
    closeConfirm();
    if (cb) {
      try {
        await cb();
      } catch (err) {
        // If callback throws, show a generic error toast
        console.error('Confirm callback error', err);
        showToast('error', 'Action failed');
      }
    }
  };

  // --------------------
  // Auth check / initial loads
  // --------------------
  useEffect(() => {
    const ac = new AbortController();

    async function checkAuth() {
      try {
        const base = process.env.NEXT_PUBLIC_API_BASE ?? '';
        const res = await fetch(`${base}/api/user/me`, {
          method: 'GET',
          credentials: 'include',
          signal: ac.signal,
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

  // fetch CSRF token (same approach you use elsewhere)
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
          signal: ac.signal,
        });
        if (res.ok) {
          const json = await res.json();
          if (json && json.token) {
            setCsrfToken(json.token);
            return;
          }
        }
      } catch (err) {
        // ignore - fallback below
      }

      const cookieToken = getCookie('XSRF-TOKEN');
      if (cookieToken) setCsrfToken(cookieToken);
    })();

    return () => ac.abort();
  }, []);

  // load teams (created by you), invites (for you), and shared tasks
  useEffect(() => {
    const ac = new AbortController();

    (async () => {
      try {
        const base = process.env.NEXT_PUBLIC_API_BASE ?? '';

        // my teams
        const tRes = await fetch(`${base}/api/teams/my`, {
          method: 'GET',
          credentials: 'include',
          signal: ac.signal,
        });
        if (tRes.ok) {
          const arr = await tRes.json();
          setTeams(arr);
          if (arr.length > 0) setSelectedTeamId(arr[0].id);
        } else {
          // if unauthorized the earlier checkAuth should have redirected
          console.warn('Failed to load teams', await tRes.text());
        }

        // shared tasks
        const sRes = await fetch(`${base}/api/teams/shared-tasks`, {
          method: 'GET',
          credentials: 'include',
          signal: ac.signal,
        });
        if (sRes.ok) {
          const tasks = await sRes.json();
          setSharedTasks(tasks);
        }

        // my invites
        const iRes = await fetch(`${base}/api/teams/invites/me`, {
          method: 'GET',
          credentials: 'include',
          signal: ac.signal,
        });
        if (iRes.ok) {
          const invites = await iRes.json();
          setPendingInvites(invites);
        }
      } catch (err) {
        if (err.name === 'AbortError') return;
        console.error('Failed to load team data', err);
      }
    })();

    return () => ac.abort();
  }, []);

  // keep page invisible until auth confirmed
  if (loading) return null;

  // helpers to find selected team and members
  const selectedTeam = teams.find(t => t.id === selectedTeamId) || (teams.length ? teams[0] : null);
  const selectedMembers = selectedTeam ? (selectedTeam.members || []) : [];

  // Create team
  const handleCreateTeam = async (e) => {
    e.preventDefault();
    if (!teamName.trim()) {
      showToast('error', 'Please enter a team name.');
      return;
    }

    setCreating(true);
    try {
      const base = process.env.NEXT_PUBLIC_API_BASE ?? '';
      const payload = { name: teamName, description: teamDesc, visibility: teamVisibility };
      const res = await fetch(`${base}/api/teams`, {
        method: 'POST',
        credentials: 'include',
        headers: {
          'Content-Type': 'application/json',
          ...(csrfToken ? { 'X-XSRF-TOKEN': csrfToken } : {})
        },
        body: JSON.stringify(payload)
      });

      if (!res.ok) {
        const txt = await res.text();
        console.error('Create team failed', txt);
        showToast('error', 'Create team failed: ' + txt);
        setCreating(false);
        return;
      }

      const created = await res.json();
      // append to local teams
      setTeams(prev => [created, ...prev]);
      setTeamName('');
      setTeamDesc('');
      setTeamVisibility('private');
      setActiveSection('members');
      setSelectedTeamId(created.id);

      // show success box (bottom-right)
      showToast('success', `Team "${created.name}" created`);
    } catch (err) {
      console.error('Create team error', err);
      showToast('error', 'Create team error');
    } finally {
      setCreating(false);
    }
  };

  // invite to team
  const handleInvite = async (e) => {
    e.preventDefault();
    if (!inviteEmail.trim()) {
      showToast('error', 'Enter email to invite');
      return;
    }
    const teamIdToUse = selectedTeamId || (teams.length ? teams[0].id : null);
    if (!teamIdToUse) {
      showToast('error', 'No team selected to invite into');
      return;
    }

    try {
      const base = process.env.NEXT_PUBLIC_API_BASE ?? '';
      const payload = { invitedEmail: inviteEmail.trim() };
      const res = await fetch(`${base}/api/teams/${teamIdToUse}/invite`, {
        method: 'POST',
        credentials: 'include',
        headers: {
          'Content-Type': 'application/json',
          ...(csrfToken ? { 'X-XSRF-TOKEN': csrfToken } : {})
        },
        body: JSON.stringify(payload)
      });

      if (!res.ok) {
        const txt = await res.text();
        console.error('Invite failed', txt);
        showToast('error', 'Invite failed: ' + txt);
        return;
      }

      const created = await res.json();
      showToast('success', `Invite sent to ${created.invitedEmail} for team ${created.teamName}`);
      setInviteEmail('');

      // optionally reload invites so host sees outgoing invites? We'll refresh invites list
      const iRes = await fetch(`${base}/api/teams/invites/me`, {
        method: 'GET',
        credentials: 'include'
      });
      if (iRes.ok) {
        setPendingInvites(await iRes.json());
      }
    } catch (err) {
      console.error('Invite error', err);
      showToast('error', 'Invite error');
    }
  };

  // Accept invite (for the logged in user). This function performs the server call.
  const acceptInviteConfirmed = async (inviteId) => {
    try {
      const base = process.env.NEXT_PUBLIC_API_BASE ?? '';
      const res = await fetch(`${base}/api/teams/invites/${inviteId}/accept`, {
        method: 'POST',
        credentials: 'include',
        headers: {
          ...(csrfToken ? { 'X-XSRF-TOKEN': csrfToken } : {})
        }
      });
      if (!res.ok) {
        const txt = await res.text();
        console.error('Accept invite failed', txt);
        showToast('error', 'Accept invite failed: ' + txt);
        return;
      }
      // remove invite locally
      setPendingInvites(prev => prev.filter(inv => inv.id !== inviteId));
      // reload teams to show new membership
      const tRes = await fetch(`${process.env.NEXT_PUBLIC_API_BASE ?? ''}/api/teams/my`, {
        method: 'GET',
        credentials: 'include'
      });
      if (tRes.ok) {
        const arr = await tRes.json();
        setTeams(arr);
        if (arr.length > 0 && !selectedTeamId) setSelectedTeamId(arr[0].id);
      }
      showToast('success', 'Invite accepted — you are now a member');
    } catch (err) {
      console.error('Accept invite error', err);
      showToast('error', 'Accept invite error');
    }
  };

  // Decline invite (client-side remove). Will ask for confirm via modal and then remove locally.
  const declineInviteConfirmed = async (inviteId) => {
    try {
      // There is no explicit decline endpoint in backend — easiest approach: remove locally as before.
      setPendingInvites(prev => prev.filter(inv => inv.id !== inviteId));
      showToast('success', 'Invite declined');
      // optionally notify backend using a DELETE if you add one later
    } catch (err) {
      console.error('Decline error', err);
      showToast('error', 'Decline invite error');
    }
  };

  // wrapper functions to open confirm modal for accept/decline
  const confirmAcceptInvite = (inviteId) => {
    openConfirm({
      title: 'Accept invite',
      message: 'Accept this invite and join the team?',
      onConfirm: () => acceptInviteConfirmed(inviteId),
    });
  };

  const confirmDeclineInvite = (inviteId) => {
    openConfirm({
      title: 'Decline invite',
      message: 'Decline this invite?',
      onConfirm: () => declineInviteConfirmed(inviteId),
    });
  };

  return (
    <div className={styles.wrapperdas}>
      <nav className={styles.navbar}>
        <div className={styles.navContainer}>
          <div className={styles.brand}>
            <h2>TeamTasker</h2>
          </div>

          <div className={`${styles.navLinks} ${menuOpen ? styles.navLinksOpen : ''}`}>
            <a href="/dashboard">Dashboard</a>
            <a href="/team" className={styles.active}>Teams</a>
            <a href="/profile">Profile</a>
            <a href="/logout">Logout</a>
            <button
              className={styles.closeMenuBtn}
              onClick={toggleMenu}
              aria-label="Close menu"
            >
              &times;
            </button>
          </div>

          <button
            className={styles.hamburger}
            onClick={toggleMenu}
            aria-label="Toggle menu"
          >
            <span></span>
            <span></span>
            <span></span>
          </button>
        </div>
      </nav>

      <main className={styles.main}>
        <div className={styles.teamContainer}>
          <div className={styles.header}>
            <h1>Team Management</h1>
            <p>Collaborate and manage your team tasks efficiently</p>
          </div>

          <div className={styles.teamInfo}>
            <div className={styles.teamHeader}>
              <h2>{selectedTeam ? selectedTeam.name : (teamName ? teamName : 'No team selected')}</h2>
              <span className={styles.teamStatus}>Active • {selectedMembers.length} members</span>
            </div>
            <p className={styles.teamDescription}>
              {selectedTeam ? (selectedTeam.description || 'No description') : (teamDesc ? teamDesc : 'Create or select a team')}
            </p>
          </div>

          <div className={styles.navigationTabs}>
            <button
              className={`${styles.tab} ${activeSection === 'form' ? styles.activeTab : ''}`}
              onClick={() => setActiveSection('form')}
            >
              Form Team
            </button>

            <button
              className={`${styles.tab} ${activeSection === 'members' ? styles.activeTab : ''}`}
              onClick={() => setActiveSection('members')}
            >
              Team Members
            </button>
            <button
              className={`${styles.tab} ${activeSection === 'tasks' ? styles.activeTab : ''}`}
              onClick={() => setActiveSection('tasks')}
            >
              Shared Tasks
            </button>
            <button
              className={`${styles.tab} ${activeSection === 'invites' ? styles.activeTab : ''}`}
              onClick={() => setActiveSection('invites')}
            >
              Pending Invites
            </button>
          </div>

          {/* --- Form Team Section (NEW) --- */}
          <div className={`${styles.section} ${activeSection === 'form' ? styles.active : ''}`}>
            <div className={styles.sectionHeader}>
              <h3>Create a Team</h3>
            </div>

            <div className={styles.formTeam}>
              <form onSubmit={handleCreateTeam}>
                <div className={styles.formGroup}>
                  <label htmlFor="teamName">Team Name</label>
                  <input
                    id="teamName"
                    type="text"
                    placeholder="e.g. Frontend Team"
                    value={teamName}
                    onChange={(e) => setTeamName(e.target.value)}
                    className={styles.input}
                  />
                </div>

                <div className={styles.formGroup}>
                  <label htmlFor="teamDesc">Description (optional)</label>
                  <input
                    id="teamDesc"
                    type="text"
                    placeholder="Short description"
                    value={teamDesc}
                    onChange={(e) => setTeamDesc(e.target.value)}
                    className={styles.input}
                  />
                </div>

                <div className={styles.formGroup}>
                  <label htmlFor="teamVisibility">Visibility</label>
                  <select id="teamVisibility" value={teamVisibility} onChange={(e) => setTeamVisibility(e.target.value)} className={styles.input}>
                    <option value="private">Private</option>
                    <option value="public">Public</option>
                  </select>
                </div>

                <div className={styles.formGroup}>
                  <button type="submit" className={styles.primaryBtn} disabled={creating}>
                    {creating ? 'Creating...' : 'Create Team'}
                  </button>
                </div>
              </form>
            </div>
          </div>

          {/* Team Members Section */}
          <div className={`${styles.section} ${activeSection === 'members' ? styles.active : ''}`}>
            <div className={styles.sectionHeader}>
              <h3>Team Members ({selectedMembers.length})</h3>
              <div>
                <select value={selectedTeamId || ''} onChange={(e) => setSelectedTeamId(Number(e.target.value))} className={styles.teamSelect}>
                  {teams.map(t => <option key={t.id} value={t.id}>{t.name}</option>)}
                </select>
                <button className={styles.inviteBtn} onClick={() => setActiveSection('invites')}>
                  Invite New Member
                </button>
              </div>
            </div>

            <div className={styles.membersGrid}>
              {selectedMembers.map(member => (
                <div key={member.id} className={styles.memberCard}>
                  <div className={styles.memberAvatar}>
                    {member.fullName ? member.fullName.split(' ').map(n => n[0]).join('') : member.email[0].toUpperCase()}
                  </div>
                  <div className={styles.memberInfo}>
                    <h4>{member.fullName || member.email}</h4>
                    <span className={`${styles.role} ${styles[member.role.toLowerCase()]}`}>
                      {member.role}
                    </span>
                    <p>{member.email}</p>
                    <small>{/* joinedAt not provided by DTO; omit or add when available */}</small>
                  </div>
                </div>
              ))}

              {selectedMembers.length === 0 && (
                <div className={styles.emptyState}>No members yet. Invite someone to join this team.</div>
              )}
            </div>
          </div>

          {/* Shared Tasks Section */}
          <div className={`${styles.section} ${activeSection === 'tasks' ? styles.active : ''}`}>
            <div className={styles.sectionHeader}>
              <h3>Shared Tasks ({sharedTasks.length})</h3>
            </div>

            <div className={styles.tasksList}>
              {sharedTasks.map(task => (
                <div key={task.id} className={styles.taskItem}>
                  <div className={styles.taskInfo}>
                    <h4>{task.title}</h4>
                    <p>Team: {task.team}</p>
                    <span className={styles.dueDate}>Due: {task.dueDate || '—'}</span>
                  </div>
                  <div className={styles.taskMeta}>
                    <span className={`${styles.priority} ${styles[task.priority] || ''}`}>
                      {task.priority}
                    </span>
                    <button className={styles.viewTaskBtn}>View</button>
                  </div>
                </div>
              ))}

              {sharedTasks.length === 0 && (
                <div className={styles.emptyState}>No shared tasks found for your created teams.</div>
              )}
            </div>
          </div>

          {/* Pending Invites Section */}
          <div className={`${styles.section} ${activeSection === 'invites' ? styles.active : ''}`}>
            <div className={styles.sectionHeader}>
              <h3>Pending Invites ({pendingInvites.length})</h3>
            </div>

            <div className={styles.invitesList}>
              {pendingInvites.map(invite => (
                <div key={invite.id} className={styles.inviteItem}>
                  <div className={styles.inviteInfo}>
                    <h4>{invite.teamName}</h4>
                    <p>Invited by: {invite.invitedByName}</p>
                    <small>{invite.invitedEmail}</small>
                  </div>
                  <div className={styles.inviteActions}>
                    <button
                      className={styles.acceptBtn}
                      onClick={() => confirmAcceptInvite(invite.id)}
                    >
                      Accept
                    </button>
                    <button
                      className={styles.declineBtn}
                      onClick={() => confirmDeclineInvite(invite.id)}
                    >
                      Decline
                    </button>
                  </div>
                </div>
              ))}

              {pendingInvites.length === 0 && (
                <div className={styles.emptyState}>You have no pending invites.</div>
              )}
            </div>

            {/* Invite Form */}
            <div className={styles.inviteForm}>
              <h4>Invite New Member</h4>
              <form onSubmit={handleInvite}>
                <div className={styles.formGroup}>
                  <input
                    type="email"
                    placeholder="Enter email to invite"
                    value={inviteEmail}
                    onChange={(e) => setInviteEmail(e.target.value)}
                    className={styles.usernameInput}
                  />
                  <button type="submit" className={styles.sendInviteBtn}>
                    Send Invite
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      </main>

      {/* Toast container (bottom-right) */}
      <div className={styles.toastContainer} aria-live="polite">
        {toasts.map(t => (
          <div
            key={t.id}
            className={`${styles.toast} ${t.type === 'success' ? styles.toastSuccess : styles.toastError}`}
            onClick={() => removeToast(t.id)}
            role="status"
          >
            <div className={styles.toastMessage}>{t.message}</div>
            <button className={styles.toastCloseBtn} aria-label="Dismiss">×</button>
          </div>
        ))}
      </div>

      {/* Confirm Modal (box) */}
      {confirmState.open && (
        <div className={styles.confirmOverlay}>
          <div className={styles.confirmBox}>
            <h3 className={styles.confirmTitle}>{confirmState.title}</h3>
            <p className={styles.confirmMessage}>{confirmState.message}</p>
            <div className={styles.confirmBtns}>
              <button className={styles.confirmCancel} onClick={closeConfirm}>Cancel</button>
              <button className={styles.confirmOk} onClick={handleConfirm}>Confirm</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
