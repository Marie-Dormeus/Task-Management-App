'use client';
import { useState, useEffect, useRef } from 'react';
import styles from './dashboard.module.css';

export default function DashboardWrapper({ children }) {
  const [loading, setLoading] = useState(true);

  // dashboard UI state
  const [menuOpen, setMenuOpen] = useState(false);
  const [myTasksVisible, setMyTasksVisible] = useState(true);
  const [teamTasksVisible, setTeamTasksVisible] = useState(true);
  // State to store teams for <select> options
  const [teams, setTeams] = useState([]);

  // pending invites for the logged-in user
  const [pendingInvites, setPendingInvites] = useState([]);

  // which block is currently "active" (expanded)
  const [activeBlock, setActiveBlock] = useState(null);

  // which blocks are mounted in the DOM
  const [visibleBlocks, setVisibleBlocks] = useState({
    addTask: false,
    joinTeam: false,
    viewInvites: false,
  });

  // refs to block DOM nodes
  const blockRefs = useRef({
    addTask: null,
    joinTeam: null,
    viewInvites: null,
  });

  // If we close one block and want to immediately open another,
  // store the next block here so we open it after the close transition ends.
  const pendingOpenRef = useRef(null);

  // CSRF token for POST/DELETE requests (read from /api/auth/csrf or cookie fallback)
  const [csrfToken, setCsrfToken] = useState(null);

  // convert your static arrays into state so we can update when a task is created
  const [myTasks, setMyTasks] = useState([
    { id: 1, title: 'Complete project proposal', dueDate: '2023-06-15', priority: 'high' },
    { id: 2, title: 'Review team submissions', dueDate: '2023-06-18', priority: 'medium' },
  ]);

  const [teamTasks, setTeamTasks] = useState([
    { id: 1, title: 'Update documentation', dueDate: '2023-06-20', priority: 'medium', team: 'Frontend' },
    { id: 2, title: 'Prepare client presentation', dueDate: '2023-06-22', priority: 'high', team: 'Marketing' },
  ]);

  // Toast state: mounted controls whether DOM exists; visible controls animation state
  const [toastMounted, setToastMounted] = useState(false);
  const [toastVisible, setToastVisible] = useState(false);
  const toastTimersRef = useRef({ hide: null, unmount: null, showDelay: null });

  // Choice box (the new UI box shown after accept/decline)
  const [choiceMounted, setChoiceMounted] = useState(false);
  const [choiceVisible, setChoiceVisible] = useState(false);
  const [choiceMessage, setChoiceMessage] = useState('');
  const [choiceVariant, setChoiceVariant] = useState('info'); // 'info' | 'success' | 'error'
  const [choiceContext, setChoiceContext] = useState(null); // 'accept' | 'decline' | null
  const choiceTimersRef = useRef({ hide: null, unmount: null, showDelay: null });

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

  // fetch CSRF token on mount (uses your existing /api/auth/csrf endpoint or cookie fallback)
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
        // ignore - fallback to cookie
      }

      // fallback: read XSRF-TOKEN cookie set by CookieCsrfTokenRepository
      const cookieToken = getCookie('XSRF-TOKEN');
      if (cookieToken) setCsrfToken(cookieToken);
    })();

    return () => ac.abort();
  }, []);

  // NEW: fetch teams for the session user to populate <select> options
  useEffect(() => {
    const ac = new AbortController();
    (async () => {
      try {
        const base = process.env.NEXT_PUBLIC_API_BASE ?? '';
        const res = await fetch(`${base}/api/teams/options`, {
          method: 'GET',
          credentials: 'include',
          signal: ac.signal
        });

        if (!res.ok) {
          if (res.status === 401) {
            window.location.href = '/login';
          }
          return;
        }

        const list = await res.json(); // expected: [{ id, name }, ...]
        setTeams(Array.isArray(list) ? list : []);
      } catch (err) {
        if (err.name === 'AbortError') return;
        console.error('Failed to load teams:', err);
      }
    })();
    return () => ac.abort();
  }, []); // run once on mount

  // NEW: fetch tasks for the session user and populate myTasks/teamTasks
  useEffect(() => {
    const ac = new AbortController();
    (async () => {
      try {
        const base = process.env.NEXT_PUBLIC_API_BASE ?? '';
        const res = await fetch(`${base}/api/tasks/my`, {
          method: 'GET',
          credentials: 'include',
          signal: ac.signal
        });
        if (!res.ok) {
          return;
        }
        const list = await res.json();
        // list contains TaskResponse objects: { id, title, dueDate, priority, type, team }
        setMyTasks(list.filter(t => t.type !== 'team'));
        setTeamTasks(list.filter(t => t.type === 'team'));
      } catch (err) {
        if (err.name === 'AbortError') return;
        console.error('Failed to load tasks:', err);
      }
    })();
    return () => ac.abort();
  }, []); // run once on mount

  // NEW: fetch pending invites for the logged in user (populate Join Team block)
  useEffect(() => {
    const ac = new AbortController();

    (async () => {
      try {
        const base = process.env.NEXT_PUBLIC_API_BASE ?? '';
        const res = await fetch(`${base}/api/teams/invites/me`, {
          method: 'GET',
          credentials: 'include',
          signal: ac.signal
        });
        if (!res.ok) {
          if (res.status === 401) {
            window.location.href = '/login';
          }
          return;
        }
        const invites = await res.json(); // { id, teamId, teamName, invitedEmail, invitedByName }
        setPendingInvites(Array.isArray(invites) ? invites : []);
      } catch (err) {
        if (err.name === 'AbortError') return;
        console.error('Failed to load invites:', err);
      }
    })();

    return () => ac.abort();
  }, []); // run once on mount

  // cleanup toast & choice timers on unmount
  useEffect(() => {
    return () => {
      clearTimeout(toastTimersRef.current.showDelay);
      clearTimeout(toastTimersRef.current.hide);
      clearTimeout(toastTimersRef.current.unmount);
      clearTimeout(choiceTimersRef.current.showDelay);
      clearTimeout(choiceTimersRef.current.hide);
      clearTimeout(choiceTimersRef.current.unmount);
    };
  }, []);

  if (loading) return null;

  const toggleMenu = () => setMenuOpen(prev => !prev);

  // helper: mount a block (so it's in the DOM) then expand it smoothly
  const openBlock = (blockName) => {
    // mount
    setVisibleBlocks(prev => ({ ...prev, [blockName]: true }));

    // after mount, measure and animate
    requestAnimationFrame(() => {
      const el = blockRefs.current[blockName];
      if (!el) return;

      // start from 0 explicitly to ensure transition occurs
      el.style.maxHeight = '0px';
      // ensure padding/opacity transition works by marking open class after reflow
      void el.offsetHeight; // force reflow

      const scroll = el.scrollHeight;
      // set to measured height -> transition will animate max-height
      el.style.maxHeight = `${scroll}px`;
      el.classList.add(styles.open); // class triggers opacity/transform
      setActiveBlock(blockName);
    });
  };

  // helper: collapse a block smoothly then unmount on transition end
  const closeBlock = (blockName) => {
    const el = blockRefs.current[blockName];
    if (!el) {
      // not mounted; ensure visible flag false
      setVisibleBlocks(prev => ({ ...prev, [blockName]: false }));
      setActiveBlock(prev => (prev === blockName ? null : prev));
      return;
    }

    // Ensure maxHeight is current content height (helps when content changed)
    el.style.maxHeight = `${el.scrollHeight}px`;
    // Force a reflow then set to 0 to trigger transition
    requestAnimationFrame(() => {
      el.style.maxHeight = '0px';
      el.classList.remove(styles.open);
    });

    setActiveBlock(prev => (prev === blockName ? null : prev));
    // actual unmounting (visibleBlocks -> false) happens in onTransitionEnd below
  };

  // Toggle logic: if block already active -> close it;
  // if switching, close current then open target after close finishes;
  // otherwise just open target.
  const toggleBlock = (blockName) => {
    if (activeBlock === blockName) {
      // close the active one
      closeBlock(blockName);
      return;
    }

    if (activeBlock && activeBlock !== blockName) {
      // we are switching blocks: close current and remember the next to open
      pendingOpenRef.current = blockName;
      closeBlock(activeBlock);
      return;
    }

    // no active block -> open requested
    openBlock(blockName);
  };

  // Called when a block finishes a CSS transition. We only care about max-height
  const handleTransitionEnd = (e, blockName) => {
    if (e.propertyName !== 'max-height') return;
    const el = blockRefs.current[blockName];
    // When finished collapsing, el.style.maxHeight will be '0px' (we set it).
    if (!el) {
      // ensure unmounted
      setVisibleBlocks(prev => ({ ...prev, [blockName]: false }));
      return;
    }

    if (el.style.maxHeight === '0px') {
      // finished collapsing -> unmount it
      setVisibleBlocks(prev => ({ ...prev, [blockName]: false }));

      // If there is a pending block to open (we were switching), open it now.
      if (pendingOpenRef.current) {
        const next = pendingOpenRef.current;
        pendingOpenRef.current = null;
        // tiny delay to ensure DOM is stable
        requestAnimationFrame(() => openBlock(next));
      }
    } else {
      // finished expanding -> set maxHeight to none (auto) to allow content growth without retransition
      el.style.maxHeight = 'none';
    }
  };

  // ref setter helper
  const setBlockRef = (name) => (node) => {
    if (node) {
      blockRefs.current[name] = node;
      // ensure if mounted but was previously open, styles are consistent
      if (activeBlock === name) {
        node.classList.add(styles.open);
        node.style.maxHeight = 'none';
      } else {
        node.classList.remove(styles.open);
        node.style.maxHeight = '0px';
      }
    } else {
      blockRefs.current[name] = null;
    }
  };

  // function to show a success toast for 6s with smooth in/out
  const showSuccessToast = () => {
    // clear existing timers
    clearTimeout(toastTimersRef.current.showDelay);
    clearTimeout(toastTimersRef.current.hide);
    clearTimeout(toastTimersRef.current.unmount);

    // mount toast immediately
    setToastMounted(true);

    // small delay so initial style (off-screen) is applied before making it visible, ensuring transition
    toastTimersRef.current.showDelay = setTimeout(() => {
      setToastVisible(true);

      // hide after 6 seconds
      toastTimersRef.current.hide = setTimeout(() => {
        setToastVisible(false);
        // after transition (400ms) unmount
        toastTimersRef.current.unmount = setTimeout(() => {
          setToastMounted(false);
        }, 400);
      }, 6000);
    }, 20);
  };

  // function to show the choice box (mounted -> visible -> show message)
  const showChoiceBox = (message, variant = 'info', context = null) => {
    // clear timers
    clearTimeout(choiceTimersRef.current.showDelay);
    clearTimeout(choiceTimersRef.current.hide);
    clearTimeout(choiceTimersRef.current.unmount);

    setChoiceMessage(message);
    setChoiceVariant(variant);
    setChoiceContext(context);

    // mount then make visible
    setChoiceMounted(true);
    choiceTimersRef.current.showDelay = setTimeout(() => {
      setChoiceVisible(true);
      // optionally auto-hide after 6s for info; we'll auto-hide success/error too after 6s
      choiceTimersRef.current.hide = setTimeout(() => {
        setChoiceVisible(false);
        choiceTimersRef.current.unmount = setTimeout(() => {
          setChoiceMounted(false);
        }, 300);
      }, 6000);
    }, 20);
  };

  // Create task handler — used by both forms
  const handleCreateTask = async (e) => {
    e.preventDefault();

    const base = process.env.NEXT_PUBLIC_API_BASE ?? '';
    const form = new FormData(e.target);
    const payload = {
      title: form.get('taskTitle') || '',
      dueDate: form.get('taskDueDate') || null, // yyyy-mm-dd
      priority: form.get('taskPriority') || 'medium',
      type: form.get('taskType') || 'personal', // 'personal' or 'team'
      team: form.get('taskTeam') || null
    };

    try {
      const res = await fetch(`${base}/api/tasks`, {
        method: 'POST',
        credentials: 'include',
        headers: {
          'Content-Type': 'application/json',
          ...(csrfToken ? { 'X-XSRF-TOKEN': csrfToken } : {})
        },
        body: JSON.stringify(payload)
      });

      if (!res.ok) {
        console.error('Failed to create task', await res.text());
        return;
      }

      const created = await res.json();

      // add to appropriate local state list
      if (created.type === 'team') {
        setTeamTasks(prev => [created, ...prev]);
      } else {
        setMyTasks(prev => [created, ...prev]);
      }

      // reset the form
      e.target.reset();

      // optionally close the addTask block when created
      if (activeBlock === 'addTask') closeBlock('addTask');

      // show success toast
      showSuccessToast();
    } catch (err) {
      console.error('Create task error', err);
    }
  };

  // Accept invite (for the logged in user) — NO confirm(), uses choice box AFTER success
  const handleAcceptInvite = async (inviteId) => {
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
        // Show failure in choice box
        showChoiceBox(`Failed to accept invite: ${txt}`, 'error', 'accept');
        return;
      }
      // remove invite locally
      setPendingInvites(prev => prev.filter(inv => inv.id !== inviteId));

      // reload teams so user sees the new membership (best-effort)
      const tRes = await fetch(`${process.env.NEXT_PUBLIC_API_BASE ?? ''}/api/teams/my`, {
        method: 'GET',
        credentials: 'include'
      });
      if (tRes.ok) {
        const arr = await tRes.json();
        // If backend TeamResponse shape matches TeamPage expectations, we may want full objects here:
        setTeams(arr.map(t => ({ id: t.id, name: t.name })));
      }

      // show success choice box offering next actions
      showChoiceBox('Invite accepted — you are now a member. What would you like to do next?', 'success', 'accept');
    } catch (err) {
      console.error('Accept invite error', err);
      showChoiceBox('Accept invite failed (network error)', 'error', 'accept');
    }
  };

  // Decline invite (calls backend DELETE handler) — NO confirm(), uses choice box AFTER success
  const handleDeclineInvite = async (inviteId) => {
    try {
      const base = process.env.NEXT_PUBLIC_API_BASE ?? '';
      const res = await fetch(`${base}/api/teams/invites/${inviteId}`, {
        method: 'DELETE',
        credentials: 'include',
        headers: {
          ...(csrfToken ? { 'X-XSRF-TOKEN': csrfToken } : {})
        }
      });
      if (!res.ok) {
        const txt = await res.text();
        console.error('Decline invite failed', txt);
        showChoiceBox(`Failed to decline invite: ${txt}`, 'error', 'decline');
        return;
      }
      // remove invite locally
      setPendingInvites(prev => prev.filter(inv => inv.id !== inviteId));

      // show success choice box offering next actions
      showChoiceBox('Invite declined. Would you like to browse teams?', 'success', 'decline');
    } catch (err) {
      console.error('Decline invite error', err);
      showChoiceBox('Decline invite failed (network error)', 'error', 'decline');
    }
  };

  // choice box actions
  const handleChoicePrimary = () => {
    // Primary action depends on context
    if (choiceContext === 'accept') {
      // go to team page (view teams)
      window.location.href = '/team';
    } else if (choiceContext === 'decline') {
      // browse teams
      window.location.href = '/team';
    } else {
      // fallback: close
      closeChoiceBox();
    }
  };

  const closeChoiceBox = () => {
    clearTimeout(choiceTimersRef.current.hide);
    clearTimeout(choiceTimersRef.current.unmount);
    setChoiceVisible(false);
    // unmount after transition
    choiceTimersRef.current.unmount = setTimeout(() => {
      setChoiceMounted(false);
    }, 300);
  };

  // inline styles for toast (so you don't have to change CSS file)
  const toastBaseStyle = {
    position: 'fixed',
    right: '1.25rem',
    bottom: '1.25rem',
    background: '#2b8a3e',
    color: 'white',
    padding: '0.75rem 1rem',
    borderRadius: '0.75rem',
    boxShadow: '0 8px 24px rgba(0,0,0,0.15)',
    fontWeight: 600,
    zIndex: 9999,
    transform: 'translateX(120%)',
    opacity: 0,
    transition: 'transform 400ms cubic-bezier(.2,.9,.2,1), opacity 400ms ease',
    display: 'flex',
    alignItems: 'center',
    gap: '0.5rem',
    pointerEvents: 'auto',
  };

  const toastVisibleStyle = {
    transform: 'translateX(0)',
    opacity: 1
  };

  return (
    <div className={styles.wrapperdash}>
      <div className={styles.dashboardLayout}>
        {/* Sidebar for desktop */}
        <aside className={styles.sidebar}>
          <div className={styles.sidebarContent}>
            <div className={styles.sidebarHeader}>
              <h2>TeamTasker</h2>
            </div>

            <div className={styles.quickActions}>
              <h2>Quick Actions</h2>
              <div className={styles.actionButtons}>
                <button
                  className={styles.primaryBtn1}
                  onClick={() => toggleBlock('addTask')}
                  aria-expanded={activeBlock === 'addTask'}
                  aria-controls="addTask-block"
                >
                  Add Task
                </button>
                <button
                  className={styles.tertiaryBtn1}
                  onClick={() => toggleBlock('viewInvites')}
                  aria-expanded={activeBlock === 'viewInvites'}
                  aria-controls="viewInvites-block"
                >
                  View Invites
                </button>
              </div>
            </div>

            {/* Action Blocks in sidebar for desktop */}
            <div className={styles.actionBlocks}>
              {visibleBlocks.addTask && (
                <div
                  id="addTask-block"
                  role="region"
                  aria-label="Add Task"
                  ref={setBlockRef('addTask')}
                  onTransitionEnd={(e) => handleTransitionEnd(e, 'addTask')}
                  className={`${styles.actionBlock}`}
                >
                  <div className={styles.blockHeader}>
                    <h3>Add New Task</h3>
                    <button
                      className={styles.closeBlockBtn}
                      onClick={() => closeBlock('addTask')}
                      aria-label="Close Add Task block"
                    >
                      &times;
                    </button>
                  </div>
                  <div className={styles.blockContent}>
                    <form className={styles.taskForm} onSubmit={handleCreateTask}>
                      <div className={styles.formGroup}>
                        <label htmlFor="taskTitleDesktop">Task Title</label>
                        <input type="text" id="taskTitleDesktop" name="taskTitle" placeholder="Enter task title" />
                      </div>
                      <div className={styles.formGroup}>
                        <label htmlFor="taskDueDateDesktop">Due Date</label>
                        <input type="date" id="taskDueDateDesktop" name="taskDueDate" />
                      </div>
                      <div className={styles.formGroup}>
                        <label htmlFor="taskPriorityDesktop">Priority</label>
                        <select id="taskPriorityDesktop" name="taskPriority">
                          <option value="low">Low</option>
                          <option value="medium">Medium</option>
                          <option value="high">High</option>
                        </select>
                      </div>
                      <div className={styles.formGroup}>
                        <label htmlFor="taskTypeDesktop">Type</label>
                        <select id="taskTypeDesktop" name="taskType">
                          <option value="team">Team</option>
                          <option value="personal">Personal</option>
                        </select>
                      </div>
                      <div className={styles.formGroup}>
                        <label htmlFor="taskTeamDesktop">Team </label>
                        <select id="taskTeamDesktop" name="taskTeam">
                          <option value="">-- none --</option>
                          {teams.map(t => (
                            <option key={t.id} value={t.name}>{t.name}</option>
                          ))}
                        </select>
                      </div>
                      <button type="submit" className={styles.submitBtn}>Create Task</button>
                    </form>
                  </div>
                </div>
              )}

              {visibleBlocks.joinTeam && (
                <div
                  id="joinTeam-block"
                  role="region"
                  aria-label="Join Team"
                  ref={setBlockRef('joinTeam')}
                  onTransitionEnd={(e) => handleTransitionEnd(e, 'joinTeam')}
                  className={`${styles.actionBlock}`}
                >
                  <div className={styles.blockHeader}>
                    <h3>Your Invitations</h3>
                    <button
                      className={styles.closeBlockBtn}
                      onClick={() => closeBlock('joinTeam')}
                      aria-label="Close Join Team block"
                    >
                      &times;
                    </button>
                  </div>
                  <div className={styles.blockContent}>
                    {/* show invites or "no pending invites" */}
                    {pendingInvites.length > 0 ? (
                      <div className={styles.inviteList}>
                        {pendingInvites.map(invite => (
                          <div key={invite.id} className={styles.inviteItem}>
                            <div className={styles.inviteInfo}>
                              <h4>{invite.teamName}</h4>
                              <p>Invited by: {invite.invitedByName}</p>
                              <small>{invite.invitedEmail}</small>
                            </div>
                            <div className={styles.inviteActions}>
                              <button className={styles.acceptBtn} onClick={() => handleAcceptInvite(invite.id)}>Accept</button>
                              <button className={styles.declineBtn} onClick={() => handleDeclineInvite(invite.id)}>Decline</button>
                            </div>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <div className={styles.emptyState}>You have no pending invites.</div>
                    )}
                  </div>
                </div>
              )}

              {visibleBlocks.viewInvites && (
                <div
                  id="viewInvites-block"
                  role="region"
                  aria-label="View Invites"
                  ref={setBlockRef('viewInvites')}
                  onTransitionEnd={(e) => handleTransitionEnd(e, 'viewInvites')}
                  className={`${styles.actionBlock}`}
                >
                  <div className={styles.blockHeader}>
                    <h3>Your Invitations</h3>
                    <button
                      className={styles.closeBlockBtn}
                      onClick={() => closeBlock('viewInvites')}
                      aria-label="Close View Invites block"
                    >
                      &times;
                    </button>
                  </div>
                  <div className={styles.blockContent}>
                    <div className={styles.inviteList}>
                      {pendingInvites.length > 0 ? (
                        pendingInvites.map(invite => (
                          <div key={invite.id} className={styles.inviteItem}>
                            <div className={styles.inviteInfo}>
                              <h4>{invite.teamName}</h4>
                              <p>Invited by: {invite.invitedByName}</p>
                              <small>{invite.invitedEmail}</small>
                            </div>
                            <div className={styles.inviteActions}>
                              <button className={styles.acceptBtn} onClick={() => handleAcceptInvite(invite.id)}>Accept</button>
                              <button className={styles.declineBtn} onClick={() => handleDeclineInvite(invite.id)}>Decline</button>
                            </div>
                          </div>
                        ))
                      ) : (
                        <div className={styles.emptyState}>You have no pending invites.</div>
                      )}
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </aside>

        {/* Main content area */}
        <main className={styles.mainContent}>
          <nav className={styles.navbar}>
            <div className={styles.navContainer}>
              <div className={styles.brand}>
                <h2>TeamTasker</h2>
              </div>

              <div className={`${styles.navLinks} ${menuOpen ? styles.navLinksOpen : ''}`}>
                <a href="/task">Edit task</a>
                <a href="/team">Teams</a>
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

          <div className={styles.contentArea}>
            <div className={styles.header}>
              <h1>Dashboard</h1>
              <p>Manage your tasks and collaborate with your teams</p>
            </div>

            {/* Quick Actions for mobile only */}
            <div className={styles.mobileQuickActions}>
              <h2>Quick Actions</h2>
              <div className={styles.actionButtons}>
                <button
                  className={styles.primaryBtn}
                  onClick={() => toggleBlock('addTask')}
                  aria-expanded={activeBlock === 'addTask'}
                  aria-controls="addTask-block"
                >
                  Add Task
                </button>
                <button
                  className={styles.secondaryBtn}
                  onClick={() => toggleBlock('joinTeam')}
                  aria-expanded={activeBlock === 'joinTeam'}
                  aria-controls="joinTeam-block"
                >
                  Join Team
                </button>
                <button
                  className={styles.tertiaryBtn}
                  onClick={() => toggleBlock('viewInvites')}
                  aria-expanded={activeBlock === 'viewInvites'}
                  aria-controls="viewInvites-block"
                >
                  View Invites
                </button>
              </div>
            </div>

            {/* Action Blocks for mobile only */}
            <div className={styles.mobileActionBlocks}>
              {visibleBlocks.addTask && (
                <div
                  id="addTask-block"
                  role="region"
                  aria-label="Add Task"
                  ref={setBlockRef('addTask')}
                  onTransitionEnd={(e) => handleTransitionEnd(e, 'addTask')}
                  className={`${styles.actionBlock}`}
                >
                  <div className={styles.blockHeader}>
                    <h3>Add New Task</h3>
                    <button
                      className={styles.closeBlockBtn}
                      onClick={() => closeBlock('addTask')}
                      aria-label="Close Add Task block"
                    >
                      &times;
                    </button>
                  </div>
                  <div className={styles.blockContent}>
                    <form className={styles.taskForm} onSubmit={handleCreateTask}>
                      <div className={styles.formGroup}>
                        <label htmlFor="taskTitleMobile">Task Title</label>
                        <input type="text" id="taskTitleMobile" name="taskTitle" placeholder="Enter task title" />
                      </div>
                      <div className={styles.formGroup}>
                        <label htmlFor="taskDueDateMobile">Due Date</label>
                        <input type="date" id="taskDueDateMobile" name="taskDueDate" />
                      </div>
                      <div className={styles.formGroup}>
                        <label htmlFor="taskPriorityMobile">Priority</label>
                        <select id="taskPriorityMobile" name="taskPriority">
                          <option value="low">Low</option>
                          <option value="medium">Medium</option>
                          <option value="high">High</option>
                        </select>
                      </div>
                      <div className={styles.formGroup}>
                        <label htmlFor="taskTypeMobile">Type</label>
                        <select id="taskTypeMobile" name="taskType">
                          <option value="team">Team</option>
                          <option value="personal">Personal</option>
                        </select>
                      </div>
                      <div className={styles.formGroup}>
                        <label htmlFor="taskTeamMobile">Team </label>
                        <select id="taskTeamMobile" name="taskTeam">
                          <option value="">-- none --</option>
                          {teams.map(t => (
                            <option key={t.id} value={t.name}>{t.name}</option>
                          ))}
                        </select>
                      </div>
                      <button type="submit" className={styles.submitBtn}>Create Task</button>
                    </form>
                  </div>
                </div>
              )}

              {visibleBlocks.joinTeam && (
                <div
                  id="joinTeam-block"
                  role="region"
                  aria-label="Join Team"
                  ref={setBlockRef('joinTeam')}
                  onTransitionEnd={(e) => handleTransitionEnd(e, 'joinTeam')}
                  className={`${styles.actionBlock}`}
                >
                  <div className={styles.blockHeader}>
                    <h3>Your Invitations</h3>
                    <button
                      className={styles.closeBlockBtn}
                      onClick={() => closeBlock('joinTeam')}
                      aria-label="Close Join Team block"
                    >
                      &times;
                    </button>
                  </div>
                  <div className={styles.blockContent}>
                    {pendingInvites.length > 0 ? (
                      <div className={styles.inviteList}>
                        {pendingInvites.map(invite => (
                          <div key={invite.id} className={styles.inviteItem}>
                            <div className={styles.inviteInfo}>
                              <h4>{invite.teamName}</h4>
                              <p>Invited by: {invite.invitedByName}</p>
                              <small>{invite.invitedEmail}</small>
                            </div>
                            <div className={styles.inviteActions}>
                              <button className={styles.acceptBtn} onClick={() => handleAcceptInvite(invite.id)}>Accept</button>
                              <button className={styles.declineBtn} onClick={() => handleDeclineInvite(invite.id)}>Decline</button>
                            </div>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <div className={styles.emptyState}>You have no pending invites.</div>
                    )}
                  </div>
                </div>
              )}

              {visibleBlocks.viewInvites && (
                <div
                  id="viewInvites-block"
                  role="region"
                  aria-label="View Invites"
                  ref={setBlockRef('viewInvites')}
                  onTransitionEnd={(e) => handleTransitionEnd(e, 'viewInvites')}
                  className={`${styles.actionBlock}`}
                >
                  <div className={styles.blockHeader}>
                    <h3>Your Invitations</h3>
                    <button
                      className={styles.closeBlockBtn}
                      onClick={() => closeBlock('viewInvites')}
                      aria-label="Close View Invites block"
                    >
                      &times;
                    </button>
                  </div>
                  <div className={styles.blockContent}>
                    <div className={styles.inviteList}>
                      {pendingInvites.length > 0 ? (
                        pendingInvites.map(invite => (
                          <div key={invite.id} className={styles.inviteItem}>
                            <div className={styles.inviteInfo}>
                              <h4>{invite.teamName}</h4>
                              <p>Invited by: {invite.invitedByName}</p>
                              <small>{invite.invitedEmail}</small>
                            </div>
                            <div className={styles.inviteActions}>
                              <button className={styles.acceptBtn} onClick={() => handleAcceptInvite(invite.id)}>Accept</button>
                              <button className={styles.declineBtn} onClick={() => handleDeclineInvite(invite.id)}>Decline</button>
                            </div>
                          </div>
                        ))
                      ) : (
                        <div className={styles.emptyState}>You have no pending invites.</div>
                      )}
                    </div>
                  </div>
                </div>
              )}
            </div>

            <div className={styles.content}>
              {/* My Tasks Section */}
              <div className={`${styles.section} ${myTasksVisible ? '' : styles.hidden}`}>
                <div className={styles.sectionHeader}>
                  <h2>My Tasks</h2>
                  <button
                    className={styles.closeBtn}
                    onClick={() => setMyTasksVisible(false)}
                    aria-label="Close My Tasks section"
                  >
                    &times;
                  </button>
                </div>
                <div className={styles.taskList}>
                  {myTasks.length > 0 ? (
                    <ul className={styles.taskItems}>
                      {myTasks.map(task => (
                        <li key={`my-${task.id}`} className={styles.taskItem}>
                          <div className={styles.taskInfo}>
                            <h3>{task.title}</h3>
                            <p>Due: {task.dueDate}</p>
                          </div>
                          <span className={`${styles.priority} ${styles[task.priority]}`}>
                            {task.priority}
                          </span>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <div className={styles.emptyState}>
                      <p>You don't have any tasks yet</p>
                      <button className={styles.textBtn}>Create your first task</button>
                    </div>
                  )}
                </div>
              </div>

              {/* Team Tasks Section */}
              <div className={`${styles.section} ${teamTasksVisible ? '' : styles.hidden}`}>
                <div className={styles.sectionHeader}>
                  <h2>Team Tasks</h2>
                  <button
                    className={styles.closeBtn}
                    onClick={() => setTeamTasksVisible(false)}
                    aria-label="Close Team Tasks section"
                  >
                    &times;
                  </button>
                </div>
                <div className={styles.taskList}>
                  {teamTasks.length > 0 ? (
                    <ul className={styles.taskItems}>
                      {teamTasks.map(task => (
                        <li key={`team-${task.id}`} className={styles.taskItem}>
                          <div className={styles.taskInfo}>
                            <h3>{task.title}</h3>
                            <p>Team: {task.team} • Due: {task.dueDate}</p>
                          </div>
                          <span className={`${styles.priority} ${styles[task.priority]}`}>
                            {task.priority}
                          </span>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <div className={styles.emptyState}>
                      <p>No team tasks available</p>
                      <p className={styles.hint}>Join a team to see shared tasks</p>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </main>
      </div>

      {/* Success toast (mounted while toastMounted; visibility controlled by toastVisible for smooth in/out) */}
      {toastMounted && (
        <div
          role="status"
          aria-live="polite"
          style={{
            ...toastBaseStyle,
            ...(toastVisible ? toastVisibleStyle : {}),
          }}
        >
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden>
            <path d="M20 6L9 17l-5-5" stroke="white" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"/>
          </svg>
          <span>Task created successfully!</span>
        </div>
      )}

      {/* Choice box (appears after accept/decline or to show error) */}
      {choiceMounted && (
        <div
          className={`${styles['choice-box-overlay']}`}
          aria-live="polite"
          role="status"
          >
          <div
            className={`${styles['choice-box']} ${choiceVisible ? styles['choice-box--visible'] : ''} ${choiceVariant === 'success' ? styles['choice-box--success'] : ''} ${choiceVariant === 'error' ? styles['choice-box--error'] : ''}`}
          >
            <div className={styles['choice-box__body']}>
              <div className={styles['choice-box__icon']} aria-hidden>
                {choiceVariant === 'success' ? '✅' : choiceVariant === 'error' ? '⚠️' : 'ℹ️'}
              </div>
              <div className={styles['choice-box__message']}>
                {choiceMessage}
              </div>
            </div>
            <div className={styles['choice-box__actions']}>
              <button className={styles['choice-box__primary']} onClick={handleChoicePrimary}>
                {choiceContext === 'accept' ? 'View Teams' : choiceContext === 'decline' ? 'Browse Teams' : 'OK'}
              </button>
              <button className={styles['choice-box__secondary']} onClick={closeChoiceBox}>Close</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
