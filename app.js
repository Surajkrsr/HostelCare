(() => {
  'use strict';

  const STORAGE_KEY = 'hostelcare_state_v1';
  const TECHNICIANS = ['Technician Suraj', 'Ramesh K.', 'Vikram S.', 'Priya M.'];

  const PHOTO_LABELS = {
    pipe: '📷 Washbasin Pipe Leak Photo',
    fan: '📷 Ceiling Fan Switch Photo',
    door: '📷 Door Latch / Hinge Photo',
    router: '📷 Corridor Wi-Fi AP LED Photo'
  };

  const DEFAULT_COMPLAINTS = [
    {
      id: 'HC-104',
      student: 'Suraj',
      category: 'Plumbing',
      block: 'Block D',
      room: 'Room 204',
      title: 'Leaking Washbasin Pipe',
      description: 'Steady water drip under sink trap causing damp floor near doorway.',
      priority: 'High',
      status: 'In Progress',
      assignedTo: 'Technician Suraj',
      eta: '12:30 PM',
      photo: 'pipe',
      completionNote: '',
      rating: null,
      thumbs: null,
      createdAt: 'Today, 09:15 AM'
    },
    {
      id: 'HC-105',
      student: 'Suraj',
      category: 'Electrical',
      block: 'Block D',
      room: 'Room 204',
      title: 'Study Desk Tube Light Flickering',
      description: 'Tube light starter blinks continuously when switched on.',
      priority: 'Medium',
      status: 'Pending',
      assignedTo: '',
      eta: '',
      photo: 'fan',
      completionNote: '',
      rating: null,
      thumbs: null,
      createdAt: 'Today, 10:02 AM'
    },
    {
      id: 'HC-103',
      student: 'Ananya R.',
      category: 'Wi-Fi / Network',
      block: 'Block B',
      room: 'Room 112',
      title: 'Corridor Access Point Offline',
      description: 'No Wi-Fi signal on 1st floor east wing since last evening.',
      priority: 'High',
      status: 'Pending',
      assignedTo: '',
      eta: '',
      photo: 'router',
      completionNote: '',
      rating: null,
      thumbs: null,
      createdAt: 'Today, 08:40 AM'
    },
    {
      id: 'HC-102',
      student: 'Suraj',
      category: 'Carpentry',
      block: 'Block D',
      room: 'Room 204',
      title: 'Wardrobe Hinge Loose',
      description: 'Top hinge screw came out of wooden frame.',
      priority: 'Low',
      status: 'Assigned',
      assignedTo: 'Vikram S.',
      eta: '03:00 PM',
      photo: 'door',
      completionNote: '',
      rating: null,
      thumbs: null,
      createdAt: 'Yesterday, 04:20 PM'
    },
    {
      id: 'HC-101',
      student: 'Suraj',
      category: 'Plumbing',
      block: 'Block D',
      room: 'Room 204',
      title: 'Shower Mixer Valve Tight',
      description: 'Replaced internal ceramic cartridge and sealed gasket.',
      priority: 'Medium',
      status: 'Completed',
      assignedTo: 'Technician Suraj',
      eta: 'Resolved',
      photo: 'pipe',
      completionNote: 'Cartridge replaced & pressure tested.',
      rating: 5,
      thumbs: 'up',
      createdAt: 'Yesterday, 11:10 AM'
    },
    {
      id: 'HC-100',
      student: 'Karan M.',
      category: 'Electrical',
      block: 'Block A',
      room: 'Room 305',
      title: 'Socket Outlet Sparking',
      description: 'Replaced 6A/16A modular socket and tightened earthing.',
      priority: 'High',
      status: 'Completed',
      assignedTo: 'Ramesh K.',
      eta: 'Resolved',
      photo: 'fan',
      completionNote: 'New heavy-duty socket installed.',
      rating: 5,
      thumbs: 'up',
      createdAt: '2 days ago'
    }
  ];

  let state = loadState();
  let activeView = 'home';
  let studentFilter = 'All';
  let selectedTabletId = state.complaints[0]?.id || 'HC-104';
  let selectedCampusBlock = 'Block D';
  let mobileRating = 5;
  let mobileThumb = 'up';
  let demoTimer = null;
  let demoScene = 0;
  let demoPlaying = true;
  let lifecycleTimer = null;

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed.complaints) && parsed.complaints.length > 0) {
          return parsed;
        }
      }
    } catch (_) {
      // ignore storage errors
    }
    return {
      complaints: structuredClone(DEFAULT_COMPLAINTS),
      baseAddressed: 450,
      nextSeq: 106
    };
  }

  function saveState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (_) {
      // ignore storage errors
    }
  }

  function showToast(message) {
    const region = document.getElementById('toast-region');
    if (!region) return;
    const el = document.createElement('div');
    el.className = 'toast';
    el.textContent = message;
    region.appendChild(el);
    setTimeout(() => {
      el.remove();
    }, 3200);
  }

  function escapeHtml(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function statusBadgeClass(status) {
    switch (status) {
      case 'Pending': return 'badge-pending';
      case 'Assigned':
      case 'In Progress': return 'badge-progress';
      case 'Completed': return 'badge-completed';
      case 'Rejected': return 'badge-rejected';
      default: return 'badge-pending';
    }
  }

  function priorityBadgeClass(priority) {
    if (priority === 'High') return 'badge-high';
    if (priority === 'Medium') return 'badge-medium';
    return 'badge-low';
  }

  // ==================== Navigation & View Switching ====================
  function switchView(viewName, scrollTargetId = null) {
    const valid = ['home', 'student', 'warden', 'technician', 'analytics', 'team'];
    if (!valid.includes(viewName)) viewName = 'home';
    activeView = viewName;

    document.querySelectorAll('.view-section').forEach((sec) => {
      const isMatch = sec.id === `view-${viewName}`;
      sec.hidden = !isMatch;
      sec.classList.toggle('active', isMatch);
    });

    document.querySelectorAll('[data-nav]').forEach((link) => {
      link.classList.toggle('active', link.getAttribute('data-nav') === viewName);
    });

    const mobileNav = document.getElementById('mobile-nav');
    const menuBtn = document.getElementById('mobile-menu-toggle');
    if (mobileNav && !mobileNav.hidden) {
      mobileNav.hidden = true;
      menuBtn?.setAttribute('aria-expanded', 'false');
    }

    renderAll();

    if (scrollTargetId) {
      requestAnimationFrame(() => {
        const target = document.getElementById(scrollTargetId);
        target?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      });
    } else {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }

  // ==================== Render Home Hero Tablet & Metrics ====================
  function renderHeroAndMetrics() {
    const surajTickets = state.complaints.filter((c) => c.student === 'Suraj');
    const pendingCount = surajTickets.filter((c) => c.status === 'Pending' || c.status === 'Assigned' || c.status === 'In Progress').length;
    const resolvedBase = 10 + surajTickets.filter((c) => c.status === 'Completed').length;

    const tbPending = document.getElementById('hero-tablet-pending');
    const tbResolved = document.getElementById('hero-tablet-resolved');
    const m1Pending = document.getElementById('m1-pending');
    const m1Resolved = document.getElementById('m1-resolved');
    if (tbPending) tbPending.textContent = String(pendingCount);
    if (tbResolved) tbResolved.textContent = String(resolvedBase);
    if (m1Pending) m1Pending.textContent = String(pendingCount);
    if (m1Resolved) m1Resolved.textContent = String(resolvedBase);

    const extraResolved = state.complaints.filter((c) => c.status === 'Completed').length - 2;
    const addressedEl = document.getElementById('metric-addressed');
    if (addressedEl) {
      addressedEl.textContent = `${state.baseAddressed + Math.max(0, extraResolved)}+`;
    }

    const listEl = document.getElementById('hero-tablet-recent-list');
    if (listEl) {
      const items = state.complaints.slice(0, 4);
      listEl.innerHTML = items.map((c) => `
        <li class="trb-item ${c.id === selectedTabletId ? 'active' : ''}" data-select-tablet="${escapeHtml(c.id)}">
          <span>${escapeHtml(c.block)}, ${escapeHtml(c.room)}</span>
          <span class="badge ${statusBadgeClass(c.status)}">${escapeHtml(c.status)}</span>
        </li>
      `).join('');

      listEl.querySelectorAll('[data-select-tablet]').forEach((li) => {
        li.addEventListener('click', () => {
          selectedTabletId = li.getAttribute('data-select-tablet');
          renderHeroAndMetrics();
        });
      });
    }

    const activeTicket = state.complaints.find((c) => c.id === selectedTabletId) || state.complaints[0];
    if (activeTicket) {
      const roomEl = document.getElementById('hero-drawer-room');
      const issueEl = document.getElementById('hero-drawer-issue');
      const statusEl = document.getElementById('hero-drawer-status');
      const etaEl = document.getElementById('hero-drawer-eta');
      if (roomEl) roomEl.textContent = `Hostel ${activeTicket.block}, ${activeTicket.room}`;
      if (issueEl) issueEl.textContent = activeTicket.title;
      if (statusEl) {
        statusEl.textContent = activeTicket.status === 'In Progress' ? 'Work In Progress' : activeTicket.status;
        statusEl.className = `badge ${statusBadgeClass(activeTicket.status)}`;
      }
      if (etaEl) {
        etaEl.textContent = activeTicket.eta
          ? `Expected resolution: ${activeTicket.eta}`
          : 'Awaiting Warden review';
      }
    }
  }

  // ==================== Render Interface Map Mobile Grid ====================
  function renderMobileGrid() {
    // Column 2: Warden Desk Inbox inside Phone
    const pendingList = state.complaints.filter((c) => c.status === 'Pending');
    const inboxCount = document.getElementById('m2-inbox-count');
    const cardsEl = document.getElementById('m2-warden-cards');
    if (inboxCount) inboxCount.textContent = String(pendingList.length);
    if (cardsEl) {
      if (pendingList.length === 0) {
        cardsEl.innerHTML = `
          <div class="pw-card">
            <strong>All caught up!</strong>
            <p style="margin:4px 0 0;color:#475569;">No pending complaints in inbox. Submit a new one in Column 1 to test live dispatch.</p>
          </div>`;
      } else {
        cardsEl.innerHTML = pendingList.slice(0, 2).map((c) => `
          <div class="pw-card">
            <div class="pw-card-top">
              <strong>${escapeHtml(c.id)} • ${escapeHtml(c.room)}</strong>
              <span class="badge ${priorityBadgeClass(c.priority)}">${escapeHtml(c.priority)}</span>
            </div>
            <div>${escapeHtml(c.title)}</div>
            <div class="pw-photo-mock">${escapeHtml(PHOTO_LABELS[c.photo] || '📷 Evidence Photo')}</div>
            <div class="pw-actions">
              <button type="button" class="pw-btn pw-approve" data-quick-approve="${escapeHtml(c.id)}">Approve</button>
              <button type="button" class="pw-btn pw-reject" data-quick-reject="${escapeHtml(c.id)}">Reject</button>
            </div>
          </div>
        `).join('');

        cardsEl.querySelectorAll('[data-quick-approve]').forEach((btn) => {
          btn.addEventListener('click', () => {
            const id = btn.getAttribute('data-quick-approve');
            approveComplaint(id, 'Technician Suraj');
          });
        });
        cardsEl.querySelectorAll('[data-quick-reject]').forEach((btn) => {
          btn.addEventListener('click', () => {
            const id = btn.getAttribute('data-quick-reject');
            rejectComplaint(id);
          });
        });
      }
    }

    // Campus Map Mode
    renderCampusMap();
  }

  function renderCampusMap() {
    const blocksEl = document.getElementById('campus-blocks-container');
    const inspectorEl = document.getElementById('campus-block-inspector');
    if (!blocksEl || !inspectorEl) return;

    const blocks = ['Block A', 'Block B', 'Block C', 'Block D'];
    blocksEl.innerHTML = blocks.map((blk) => {
      const list = state.complaints.filter((c) => c.block === blk);
      const openCount = list.filter((c) => c.status !== 'Completed' && c.status !== 'Rejected').length;
      return `
        <button type="button" class="campus-block-card ${selectedCampusBlock === blk ? 'active' : ''}" data-campus-block="${blk}">
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;">
            <strong style="font-size:1.05rem;color:#0F172A;">Hostel ${blk}</strong>
            <span class="badge ${openCount > 0 ? 'badge-pending' : 'badge-completed'}">${openCount} Open</span>
          </div>
          <div style="font-size:0.82rem;color:#475569;">Total Logged: ${list.length} tickets</div>
        </button>
      `;
    }).join('');

    blocksEl.querySelectorAll('[data-campus-block]').forEach((btn) => {
      btn.addEventListener('click', () => {
        selectedCampusBlock = btn.getAttribute('data-campus-block');
        renderCampusMap();
      });
    });

    const blockTickets = state.complaints.filter((c) => c.block === selectedCampusBlock);
    inspectorEl.innerHTML = `
      <h3 style="margin:0 0 6px;">Hostel ${escapeHtml(selectedCampusBlock)} — Live Room Tickets</h3>
      <p style="margin:0 0 12px;font-size:0.84rem;color:#475569;">Click a block on the left to inspect maintenance activity.</p>
      ${blockTickets.length === 0
        ? '<p style="color:#16A34A;font-weight:600;">Zero maintenance complaints reported in this block.</p>'
        : blockTickets.map((c) => `
          <div style="background:#fff;border:1px solid #E2E8F0;border-radius:10px;padding:10px 12px;margin-bottom:8px;">
            <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;">
              <strong>${escapeHtml(c.room)} — ${escapeHtml(c.title)}</strong>
              <span class="badge ${statusBadgeClass(c.status)}">${escapeHtml(c.status)}</span>
            </div>
            <div style="font-size:0.78rem;color:#475569;margin-top:4px;">
              ${escapeHtml(c.category)} • Priority: ${escapeHtml(c.priority)} ${c.assignedTo ? `• Staff: ${escapeHtml(c.assignedTo)}` : ''}
            </div>
          </div>
        `).join('')
      }
    `;
  }

  // ==================== Render Student Portal ====================
  function renderStudentPortal() {
    const all = state.complaints;
    const setVal = (id, val) => {
      const el = document.getElementById(id);
      if (el) el.textContent = String(val);
    };
    setVal('st-kpi-total', all.length);
    setVal('st-kpi-pending', all.filter((c) => c.status === 'Pending').length);
    setVal('st-kpi-progress', all.filter((c) => c.status === 'Assigned' || c.status === 'In Progress').length);
    setVal('st-kpi-resolved', all.filter((c) => c.status === 'Completed').length);

    const listEl = document.getElementById('student-complaints-list');
    if (!listEl) return;

    const filtered = all.filter((c) => {
      if (studentFilter === 'All') return true;
      if (studentFilter === 'In Progress') return c.status === 'In Progress' || c.status === 'Assigned';
      return c.status === studentFilter;
    });

    if (filtered.length === 0) {
      listEl.innerHTML = `<div class="complaint-item">No complaints match "${escapeHtml(studentFilter)}".</div>`;
      return;
    }

    listEl.innerHTML = filtered.map((c) => {
      const stepLogged = 'done';
      const stepReviewed = c.status === 'Pending' ? 'active' : (c.status === 'Rejected' ? '' : 'done');
      const stepTech = (c.status === 'In Progress' || c.status === 'Assigned') ? 'active' : (c.status === 'Completed' ? 'done' : '');
      const stepClosed = c.status === 'Completed' ? 'done' : '';

      const ratingHtml = c.status === 'Completed'
        ? (c.rating
          ? `<span class="badge badge-completed">Rated ${c.rating}/5 ★</span>`
          : `<div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">
               <span style="font-size:0.8rem;font-weight:600;color:#163A5F;">Rate Resolution:</span>
               ${[1, 2, 3, 4, 5].map((s) => `<button type="button" class="btn btn-outline-blue btn-sm" data-rate-id="${escapeHtml(c.id)}" data-rate-val="${s}">${s}★</button>`).join('')}
             </div>`)
        : '';

      return `
        <article class="complaint-item">
          <div class="ci-top">
            <div>
              <div class="ci-title">${escapeHtml(c.id)}: ${escapeHtml(c.title)}</div>
              <div class="ci-meta">${escapeHtml(c.block)}, ${escapeHtml(c.room)} • ${escapeHtml(c.category)} • Logged ${escapeHtml(c.createdAt)}</div>
            </div>
            <div style="display:flex;gap:6px;flex-wrap:wrap;">
              <span class="badge ${priorityBadgeClass(c.priority)}">${escapeHtml(c.priority)}</span>
              <span class="badge ${statusBadgeClass(c.status)}">${escapeHtml(c.status)}</span>
            </div>
          </div>
          <p style="margin:0;font-size:0.86rem;color:#334155;">${escapeHtml(c.description)}</p>
          <div class="ci-timeline-bar">
            <div class="ctb-step ${stepLogged}">1. Logged</div>
            <div class="ctb-step ${stepReviewed}">2. Warden Review</div>
            <div class="ctb-step ${stepTech}">3. ${c.assignedTo ? escapeHtml(c.assignedTo) : 'Tech Progress'}</div>
            <div class="ctb-step ${stepClosed}">4. Completed</div>
          </div>
          ${c.completionNote ? `<div style="font-size:0.8rem;color:#166534;background:#DCFCE7;padding:6px 10px;border-radius:8px;">✓ Tech Sign-off: ${escapeHtml(c.completionNote)}</div>` : ''}
          ${ratingHtml}
        </article>
      `;
    }).join('');

    listEl.querySelectorAll('[data-rate-id]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.getAttribute('data-rate-id');
        const val = Number(btn.getAttribute('data-rate-val'));
        rateComplaint(id, val, val >= 4 ? 'up' : 'down');
      });
    });
  }

  // ==================== Render Warden Portal ====================
  function renderWardenPortal() {
    const all = state.complaints;
    const setVal = (id, val) => {
      const el = document.getElementById(id);
      if (el) el.textContent = String(val);
    };
    setVal('wd-kpi-pending', all.filter((c) => c.status === 'Pending').length);
    setVal('wd-kpi-high', all.filter((c) => c.priority === 'High' && c.status !== 'Completed' && c.status !== 'Rejected').length);
    setVal('wd-kpi-assigned', all.filter((c) => c.status === 'Assigned' || c.status === 'In Progress').length);
    setVal('wd-kpi-resolved', all.filter((c) => c.status === 'Completed').length);

    const grid = document.getElementById('warden-cards-grid');
    if (!grid) return;

    grid.innerHTML = all.map((c) => `
      <article class="ticket-card">
        <div class="ci-top">
          <div>
            <div class="ci-title">${escapeHtml(c.id)} • ${escapeHtml(c.title)}</div>
            <div class="ci-meta">${escapeHtml(c.block)}, ${escapeHtml(c.room)} • Student: ${escapeHtml(c.student)}</div>
          </div>
          <span class="badge ${statusBadgeClass(c.status)}">${escapeHtml(c.status)}</span>
        </div>
        <div class="tc-photo-preview">
          <span>${escapeHtml(PHOTO_LABELS[c.photo] || '📷 Evidence Photo')}</span>
          <span class="badge ${priorityBadgeClass(c.priority)}" style="margin-left:auto;">${escapeHtml(c.priority)} Priority</span>
        </div>
        <p style="margin:0;font-size:0.86rem;color:#334155;">${escapeHtml(c.description)}</p>
        <div class="tc-controls">
          <div class="tc-row-2">
            <select class="tc-select" data-wd-priority="${escapeHtml(c.id)}" aria-label="Priority for ${escapeHtml(c.id)}">
              ${['High', 'Medium', 'Low'].map((p) => `<option value="${p}" ${c.priority === p ? 'selected' : ''}>Priority: ${p}</option>`).join('')}
            </select>
            <select class="tc-select" data-wd-tech="${escapeHtml(c.id)}" aria-label="Assign technician for ${escapeHtml(c.id)}">
              ${TECHNICIANS.map((t) => `<option value="${escapeHtml(t)}" ${(c.assignedTo || 'Technician Suraj') === t ? 'selected' : ''}>${escapeHtml(t)}</option>`).join('')}
            </select>
          </div>
          ${c.status === 'Pending' ? `
            <div class="tc-row-2">
              <button type="button" class="btn btn-success btn-sm" data-wd-approve="${escapeHtml(c.id)}">✓ Approve &amp; Assign</button>
              <button type="button" class="btn btn-danger-outline btn-sm" data-wd-reject="${escapeHtml(c.id)}">✕ Reject</button>
            </div>
          ` : `
            <div style="font-size:0.8rem;color:#475569;font-weight:600;">
              ${c.assignedTo ? `Assigned to: ${escapeHtml(c.assignedTo)}` : 'Ticket closed'}
            </div>
          `}
        </div>
      </article>
    `).join('');

    grid.querySelectorAll('[data-wd-priority]').forEach((sel) => {
      sel.addEventListener('change', () => {
        const id = sel.getAttribute('data-wd-priority');
        const ticket = state.complaints.find((x) => x.id === id);
        if (ticket) {
          ticket.priority = sel.value;
          saveState();
          renderAll();
          showToast(`Updated ${id} priority to ${sel.value}.`);
        }
      });
    });

    grid.querySelectorAll('[data-wd-approve]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.getAttribute('data-wd-approve');
        const techSel = grid.querySelector(`[data-wd-tech="${id}"]`);
        approveComplaint(id, techSel ? techSel.value : 'Technician Suraj');
      });
    });

    grid.querySelectorAll('[data-wd-reject]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.getAttribute('data-wd-reject');
        rejectComplaint(id);
      });
    });
  }

  // ==================== Render Technician Portal ====================
  function renderTechnicianPortal() {
    const activeTech = document.getElementById('tech-selector')?.value || 'Technician Suraj';
    const relevant = state.complaints.filter((c) => c.assignedTo === activeTech || c.status === 'Assigned');

    const setVal = (id, val) => {
      const el = document.getElementById(id);
      if (el) el.textContent = String(val);
    };
    setVal('tc-kpi-assigned', relevant.filter((c) => c.status === 'Assigned').length);
    setVal('tc-kpi-progress', relevant.filter((c) => c.status === 'In Progress').length);
    setVal('tc-kpi-completed', relevant.filter((c) => c.status === 'Completed').length);

    const rated = state.complaints.filter((c) => typeof c.rating === 'number');
    const avg = rated.length ? (rated.reduce((s, c) => s + c.rating, 0) / rated.length).toFixed(1) : '4.8';
    setVal('tc-kpi-rating', `${avg} ★`);

    const grid = document.getElementById('technician-cards-grid');
    if (!grid) return;

    if (relevant.length === 0) {
      grid.innerHTML = `<div class="card"><p style="margin:0;">No tasks assigned to ${escapeHtml(activeTech)} yet. Approve a complaint in the Warden Portal to dispatch it here.</p></div>`;
      return;
    }

    grid.innerHTML = relevant.map((c) => `
      <article class="ticket-card">
        <div class="ci-top">
          <div>
            <div class="ci-title">${escapeHtml(c.id)} • ${escapeHtml(c.block)}, ${escapeHtml(c.room)}</div>
            <div class="ci-meta">${escapeHtml(c.category)} • ${escapeHtml(c.title)}</div>
          </div>
          <span class="badge ${statusBadgeClass(c.status)}">${escapeHtml(c.status)}</span>
        </div>
        <div class="tc-photo-preview">
          <span>${escapeHtml(PHOTO_LABELS[c.photo] || '📷 Student Issue Photo')}</span>
          <span class="badge ${priorityBadgeClass(c.priority)}" style="margin-left:auto;">${escapeHtml(c.priority)}</span>
        </div>
        <p style="margin:0;font-size:0.86rem;color:#334155;">${escapeHtml(c.description)}</p>
        <div class="tc-controls">
          ${c.status === 'Assigned' ? `
            <button type="button" class="btn btn-primary btn-sm" data-tech-claim="${escapeHtml(c.id)}">
              1. Claim Task &amp; Set In-Progress
            </button>
          ` : ''}
          ${c.status === 'In Progress' ? `
            <input type="text" class="tc-select" data-tech-note="${escapeHtml(c.id)}" placeholder="Completion note (e.g., Replaced faulty valve)" value="Replaced faulty component &amp; verified." />
            <button type="button" class="btn btn-success btn-sm" data-tech-complete="${escapeHtml(c.id)}">
              ✓ Upload Completion Photo &amp; Sign-off
            </button>
          ` : ''}
          ${c.status === 'Completed' ? `
            <div style="font-size:0.82rem;color:#166534;font-weight:600;">
              ✓ Signed off: ${escapeHtml(c.completionNote || 'Work completed')}
              ${c.rating ? ` • Student Rating: ${c.rating}★` : ''}
            </div>
          ` : ''}
        </div>
      </article>
    `).join('');

    grid.querySelectorAll('[data-tech-claim]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.getAttribute('data-tech-claim');
        const ticket = state.complaints.find((x) => x.id === id);
        if (ticket) {
          ticket.status = 'In Progress';
          ticket.assignedTo = activeTech;
          ticket.eta = '12:30 PM';
          saveState();
          renderAll();
          showToast(`${activeTech} started work on ${id} (ETA 12:30 PM).`);
        }
      });
    });

    grid.querySelectorAll('[data-tech-complete]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.getAttribute('data-tech-complete');
        const noteInput = grid.querySelector(`[data-tech-note="${id}"]`);
        const ticket = state.complaints.find((x) => x.id === id);
        if (ticket) {
          ticket.status = 'Completed';
          ticket.eta = 'Resolved';
          ticket.completionNote = noteInput?.value?.trim() || 'Work completed & verified with completion photo.';
          saveState();
          renderAll();
          showToast(`${id} marked Completed with photo sign-off!`);
        }
      });
    });
  }

  // ==================== Render Analytics Insights ====================
  function renderAnalytics() {
    renderBarChart('chart-categories', countBy(state.complaints, 'category'), '#2563EB');
    renderBarChart('chart-status', countBy(state.complaints, 'status'), '#163A5F');
    renderBarChart('chart-blocks', countBy(state.complaints, 'block'), '#16A34A');

    const techWrap = document.getElementById('chart-tech-table');
    if (techWrap) {
      techWrap.innerHTML = TECHNICIANS.map((t) => {
        const assigned = state.complaints.filter((c) => c.assignedTo === t);
        const closed = assigned.filter((c) => c.status === 'Completed').length;
        return `
          <div class="tpl-row">
            <div>
              <strong>${escapeHtml(t)}</strong>
              <div style="font-size:0.78rem;color:#475569;">${assigned.length} active/total tasks</div>
            </div>
            <span class="badge badge-completed">${closed} Resolved</span>
          </div>
        `;
      }).join('');
    }
  }

  function countBy(items, key) {
    const map = {};
    items.forEach((item) => {
      const val = item[key] || 'Other';
      map[val] = (map[val] || 0) + 1;
    });
    return Object.entries(map);
  }

  function renderBarChart(containerId, entries, color) {
    const el = document.getElementById(containerId);
    if (!el) return;
    if (entries.length === 0) {
      el.innerHTML = '<p>No data available.</p>';
      return;
    }
    const maxVal = Math.max(...entries.map(([, v]) => v), 1);
    const rowHeight = 36;
    const height = entries.length * rowHeight + 20;
    const bars = entries.map(([label, val], idx) => {
      const y = idx * rowHeight + 12;
      const barWidth = Math.round((val / maxVal) * 230);
      return `
        <g>
          <text x="0" y="${y + 16}" fill="#1E293B" font-size="12" font-weight="600">${escapeHtml(label)}</text>
          <rect x="135" y="${y + 3}" width="235" height="18" rx="6" fill="#E2E8F0" />
          <rect x="135" y="${y + 3}" width="${barWidth}" height="18" rx="6" fill="${color}" />
          <text x="380" y="${y + 16}" fill="#163A5F" font-size="12" font-weight="700">${val}</text>
        </g>
      `;
    }).join('');

    el.innerHTML = `<svg viewBox="0 0 410 ${height}" width="100%" role="img" aria-label="Bar chart">${bars}</svg>`;
  }

  // ==================== Core State Actions ====================
  function createComplaint({ category, block, room, title, description, priority = 'Medium', photo = 'pipe' }) {
    const id = `HC-${state.nextSeq++}`;
    const newItem = {
      id,
      student: 'Suraj',
      category,
      block,
      room,
      title,
      description,
      priority,
      status: 'Pending',
      assignedTo: '',
      eta: '',
      photo,
      completionNote: '',
      rating: null,
      thumbs: null,
      createdAt: 'Just now'
    };
    state.complaints.unshift(newItem);
    selectedTabletId = id;
    saveState();
    renderAll();
    showToast(`Complaint ${id} logged for ${block}, ${room} → sent to Warden Inbox!`);
    return newItem;
  }

  function approveComplaint(id, technicianName) {
    const ticket = state.complaints.find((c) => c.id === id);
    if (!ticket) return;
    ticket.status = 'Assigned';
    ticket.assignedTo = technicianName || 'Technician Suraj';
    ticket.eta = '12:30 PM';
    saveState();
    renderAll();
    showToast(`Warden approved ${id} and assigned ${ticket.assignedTo}.`);
  }

  function rejectComplaint(id) {
    const ticket = state.complaints.find((c) => c.id === id);
    if (!ticket) return;
    ticket.status = 'Rejected';
    saveState();
    renderAll();
    showToast(`Complaint ${id} marked Rejected.`);
  }

  function rateComplaint(id, stars, thumbs) {
    const ticket = state.complaints.find((c) => c.id === id);
    if (!ticket) return;
    ticket.rating = stars;
    ticket.thumbs = thumbs;
    saveState();
    renderAll();
    showToast(`Thank you! Saved ${stars}/5 star feedback for ${id}.`);
  }

  // ==================== Lifecycle Walkthrough Interactive Logic ====================
  const WORKFLOW_SPOTLIGHTS = {
    s1: { badge: 'Student Workflow • Step 1', text: 'Students log a complaint by choosing Category (Plumbing, Electrical, Carpentry, Wi-Fi), Hostel Block & Room, and attaching an issue photo.', portal: 'student', cta: 'Try Student Form →' },
    s2: { badge: 'Student Workflow • Step 2', text: 'Real-Time Status Tracking shows every milestone live: Logged → Warden Approved → Technician In-Progress (with ETA) → Completed.', portal: 'student', cta: 'View Live Timeline →' },
    s3: { badge: 'Student Workflow • Step 3', text: 'Once Technician Suraj uploads a completion photo, students verify the fix and submit a 1–5 Star Satisfaction rating.', portal: 'student', cta: 'Open Feedback Panel →' },
    w1: { badge: 'Warden Workflow • Step 1', text: 'Wardens open the prioritized Inbox showing all pending student tickets across Blocks A–D.', portal: 'warden', cta: 'Open Warden Inbox →' },
    w2: { badge: 'Warden Workflow • Step 2', text: 'Wardens inspect the attached issue photo and set or confirm priority level (High, Medium, Low).', portal: 'warden', cta: 'Review Photos & Priority →' },
    w3: { badge: 'Warden Workflow • Step 3', text: 'Wardens approve the complaint and dispatch the right staff member (e.g., Technician Suraj, Ramesh K., Priya M.).', portal: 'warden', cta: 'Assign Technician →' },
    t1: { badge: 'Technician Workflow • Step 1', text: 'Technicians view assigned tasks with exact Room Details and the student’s problem photo before arriving on-site.', portal: 'technician', cta: 'Open Technician Console →' },
    t2: { badge: 'Technician Workflow • Step 2', text: 'Technicians claim the task and switch status to In-Progress (updating student ETA to 12:30 PM) or Work Completed.', portal: 'technician', cta: 'Update Task Status →' },
    t3: { badge: 'Technician Workflow • Step 3', text: 'Upon finishing the repair, the technician uploads a completion photo and signs off to close the ticket.', portal: 'technician', cta: 'Complete & Sign Off →' }
  };

  function setSpotlightStep(stepKey) {
    const info = WORKFLOW_SPOTLIGHTS[stepKey];
    if (!info) return;
    document.querySelectorAll('.wf-step-card').forEach((btn) => {
      btn.classList.toggle('active', btn.getAttribute('data-wf-step') === stepKey);
    });
    const badgeEl = document.getElementById('wf-spot-badge');
    const textEl = document.getElementById('wf-spot-text');
    const actionBtn = document.getElementById('wf-spot-action');
    if (badgeEl) badgeEl.textContent = info.badge;
    if (textEl) textEl.textContent = info.text;
    if (actionBtn) {
      actionBtn.textContent = info.cta;
      actionBtn.onclick = () => switchView(info.portal);
    }
  }

  // ==================== Demo Video Modal ====================
  const DEMO_SCENES = [
    {
      kicker: 'Scene 1 of 4 • Student Portal',
      title: 'Suraj Logs a Plumbing Complaint in 20 Seconds',
      body: 'Suraj opens HostelCare on tablet or mobile, selects Plumbing → Block D, Room 204, attaches a photo of the leaking washbasin pipe, and hits Submit.'
    },
    {
      kicker: 'Scene 2 of 4 • Warden Desk',
      title: 'Warden Reviews Photo Evidence & Dispatches Staff',
      body: 'The complaint lands instantly in the Warden Inbox. The Warden verifies High priority and assigns Technician Suraj with one click.'
    },
    {
      kicker: 'Scene 3 of 4 • Technician Console',
      title: 'Technician Suraj Claims Task & Updates Live ETA',
      body: 'Technician Suraj sees Room 204 details on his phone, marks Status: Work In Progress (expected resolution: 12:30 PM), repairs the pipe, and uploads completion proof.'
    },
    {
      kicker: 'Scene 4 of 4 • Completion & Analytics',
      title: '5-Star Feedback & Real-Time Campus Metrics',
      body: 'Suraj receives completion notification, gives 5★ feedback, and campus metrics update automatically (94% Student Satisfaction, 4.5h Avg Resolution).'
    }
  ];

  function renderDemoScene() {
    const stage = document.getElementById('demo-stage');
    const fill = document.getElementById('demo-progress-fill');
    const s = DEMO_SCENES[demoScene];
    if (stage && s) {
      stage.innerHTML = `
        <span class="role-badge role-student" style="align-self:flex-start;margin:0;">${escapeHtml(s.kicker)}</span>
        <h3 style="margin:0;font-size:1.5rem;color:#fff;">${escapeHtml(s.title)}</h3>
        <p style="margin:0;color:#E2E8F0;font-size:1rem;max-width:640px;">${escapeHtml(s.body)}</p>
      `;
    }
    if (fill) fill.style.width = `${((demoScene + 1) / DEMO_SCENES.length) * 100}%`;
    document.querySelectorAll('.ds-tab').forEach((t) => {
      t.classList.toggle('active', Number(t.getAttribute('data-scene')) === demoScene);
    });
  }

  function openDemoModal() {
    const modal = document.getElementById('demo-video-modal');
    if (!modal) return;
    modal.hidden = false;
    demoScene = 0;
    demoPlaying = true;
    renderDemoScene();
    clearInterval(demoTimer);
    demoTimer = setInterval(() => {
      if (demoPlaying) {
        demoScene = (demoScene + 1) % DEMO_SCENES.length;
        renderDemoScene();
      }
    }, 3400);
  }

  function openScreenInspector(type) {
    const modal = document.getElementById('screen-inspector-modal');
    const titleEl = document.getElementById('inspector-modal-title');
    const badgeEl = document.getElementById('inspector-badge');
    const bodyEl = document.getElementById('inspector-body');
    if (!modal || !bodyEl) return;

    const specs = {
      student: {
        badge: 'Screen 1 • Student Mobile Prototype',
        title: 'Student Dashboard & Submission Form',
        desc: 'High-contrast mobile card displaying Pending vs. Resolved counts and a single-tap complaint submission drawer.',
        portal: 'student'
      },
      warden: {
        badge: 'Screen 2 • Warden Mobile Prototype',
        title: 'Warden Desk UI & Reviewer Task Cards',
        desc: 'Swipeable task cards with photo evidence preview, High/Medium priority tags, and one-tap Approve or Reject buttons.',
        portal: 'warden'
      },
      timeline: {
        badge: 'Screen 3 • Real-Time Feature Grid',
        title: 'Mobile Timeline Tracking (ETA: 12:30 PM)',
        desc: 'Live status tracker showing Status: Work In Progress (expected resolution: 12:30 PM) with timestamped milestones.',
        portal: 'student'
      },
      technician: {
        badge: 'Screen 4 • Technician & Feedback',
        title: 'Technician Completion & 5-Star Feedback',
        desc: 'Technician field sign-off paired with student thumbs-up/down satisfaction and interactive 5-star rating selector.',
        portal: 'technician'
      }
    };
    const info = specs[type] || specs.student;
    if (badgeEl) badgeEl.textContent = info.badge;
    if (titleEl) titleEl.textContent = info.title;
    bodyEl.innerHTML = `
      <p style="margin:0 0 14px;color:#334155;">${escapeHtml(info.desc)}</p>
      <div style="display:flex;gap:10px;flex-wrap:wrap;">
        <button type="button" class="btn btn-primary" id="inspector-go-portal">Open Full Interactive Portal →</button>
        <button type="button" class="btn btn-ghost" data-close-modal="screen-inspector-modal">Close</button>
      </div>
    `;
    modal.hidden = false;
    document.getElementById('inspector-go-portal')?.addEventListener('click', () => {
      modal.hidden = true;
      switchView(info.portal);
    });
    bodyEl.querySelector('[data-close-modal]')?.addEventListener('click', () => {
      modal.hidden = true;
    });
  }

  function renderAll() {
    renderHeroAndMetrics();
    renderMobileGrid();
    renderStudentPortal();
    renderWardenPortal();
    renderTechnicianPortal();
    renderAnalytics();
  }

  // ==================== Event Wiring ====================
  function initEvents() {
    // Global Navigation
    document.querySelectorAll('[data-nav]').forEach((el) => {
      el.addEventListener('click', (e) => {
        e.preventDefault();
        switchView(el.getAttribute('data-nav'));
      });
    });

    // Mobile Menu Toggle
    const menuBtn = document.getElementById('mobile-menu-toggle');
    const mobileNav = document.getElementById('mobile-nav');
    menuBtn?.addEventListener('click', () => {
      const open = mobileNav.hidden;
      mobileNav.hidden = !open;
      menuBtn.setAttribute('aria-expanded', String(open));
    });

    // Header & Hero CTAs
    document.getElementById('btn-interactive-map')?.addEventListener('click', () => {
      switchView('home', 'interface-map-section');
    });
    document.getElementById('hero-btn-prototype-map')?.addEventListener('click', () => {
      switchView('home', 'interface-map-section');
    });
    document.getElementById('btn-live-showcase')?.addEventListener('click', () => {
      switchView('student');
      showToast('Live Showcase Mode: Try logging a complaint here, then check Warden & Technician Portals!');
    });
    document.getElementById('hero-btn-demo-video')?.addEventListener('click', openDemoModal);
    document.getElementById('hero-tablet-submit-btn')?.addEventListener('click', () => {
      switchView('student');
      document.getElementById('st-title')?.focus();
    });
    document.getElementById('student-open-form-btn')?.addEventListener('click', () => {
      document.getElementById('st-title')?.focus();
    });

    // Interface Map Mode Toggle
    document.querySelectorAll('[data-map-mode]').forEach((tab) => {
      tab.addEventListener('click', () => {
        const mode = tab.getAttribute('data-map-mode');
        document.querySelectorAll('[data-map-mode]').forEach((t) => {
          const active = t.getAttribute('data-map-mode') === mode;
          t.classList.toggle('active', active);
          t.setAttribute('aria-selected', String(active));
        });
        document.getElementById('imap-screens-view').hidden = mode !== 'screens';
        document.getElementById('imap-campus-view').hidden = mode !== 'campus';
      });
    });

    // Workflow Steps & Walkthrough Play
    document.querySelectorAll('[data-wf-step]').forEach((btn) => {
      btn.addEventListener('click', () => {
        clearInterval(lifecycleTimer);
        setSpotlightStep(btn.getAttribute('data-wf-step'));
      });
    });

    document.getElementById('btn-simulate-lifecycle')?.addEventListener('click', () => {
      const order = ['s1', 'w1', 'w2', 'w3', 't1', 't2', 't3', 's2', 's3'];
      let idx = 0;
      clearInterval(lifecycleTimer);
      setSpotlightStep(order[idx]);
      lifecycleTimer = setInterval(() => {
        idx += 1;
        if (idx >= order.length) {
          clearInterval(lifecycleTimer);
          return;
        }
        setSpotlightStep(order[idx]);
      }, 1700);
    });

    // Mobile Column 1 Quick Form
    document.getElementById('mobile-quick-form')?.addEventListener('submit', (e) => {
      e.preventDefault();
      const category = document.getElementById('m1-category').value;
      const loc = document.getElementById('m1-location').value.trim() || 'Block D, Room 204';
      const desc = document.getElementById('m1-desc').value.trim() || 'Maintenance request';
      const parts = loc.split(',');
      const block = parts[0]?.trim().startsWith('Block') ? parts[0].trim() : 'Block D';
      const room = parts[1]?.trim() || 'Room 204';
      createComplaint({
        category,
        block,
        room,
        title: desc,
        description: `${desc} (Submitted via Mobile Prototype Screen)`,
        priority: 'High',
        photo: 'pipe'
      });
    });

    // Mobile Column 4 Star Rating & Thumbs
    document.querySelectorAll('.thumb-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        mobileThumb = btn.getAttribute('data-thumb');
        document.querySelectorAll('.thumb-btn').forEach((b) => b.classList.toggle('active', b === btn));
      });
    });
    document.querySelectorAll('#m4-stars .star-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        mobileRating = Number(btn.getAttribute('data-star'));
        document.querySelectorAll('#m4-stars .star-btn').forEach((s) => {
          s.classList.toggle('active', Number(s.getAttribute('data-star')) <= mobileRating);
        });
        const label = document.getElementById('m4-rating-label');
        if (label) label.textContent = `${mobileRating} / 5 Stars • ${mobileRating >= 4 ? 'Excellent!' : 'Recorded'}`;
      });
    });
    document.getElementById('m4-submit-rating')?.addEventListener('click', () => {
      const completed = state.complaints.find((c) => c.status === 'Completed') || state.complaints[0];
      if (completed) {
        rateComplaint(completed.id, mobileRating, mobileThumb);
      }
    });

    // Screen Inspector Triggers
    document.querySelectorAll('[data-inspect-screen]').forEach((btn) => {
      btn.addEventListener('click', () => openScreenInspector(btn.getAttribute('data-inspect-screen')));
    });

    // Student Portal Form & Filter
    document.getElementById('student-complaint-form')?.addEventListener('submit', (e) => {
      e.preventDefault();
      const category = document.getElementById('st-category').value;
      const priority = document.getElementById('st-priority').value;
      const block = document.getElementById('st-block').value;
      const room = document.getElementById('st-room').value.trim();
      const title = document.getElementById('st-title').value.trim();
      const description = document.getElementById('st-desc').value.trim();
      const photo = document.getElementById('st-photo-preset').value;
      createComplaint({ category, block, room, title, description, priority, photo });
      e.target.reset();
      document.getElementById('st-block').value = block;
      document.getElementById('st-room').value = room;
    });

    document.querySelectorAll('#student-filter-pills .fpill').forEach((pill) => {
      pill.addEventListener('click', () => {
        studentFilter = pill.getAttribute('data-st-filter');
        document.querySelectorAll('#student-filter-pills .fpill').forEach((p) => p.classList.toggle('active', p === pill));
        renderStudentPortal();
      });
    });

    // Technician Selector & Reset Demo
    document.getElementById('tech-selector')?.addEventListener('change', renderTechnicianPortal);
    document.getElementById('btn-reset-demo')?.addEventListener('click', () => {
      state = {
        complaints: structuredClone(DEFAULT_COMPLAINTS),
        baseAddressed: 450,
        nextSeq: 106
      };
      selectedTabletId = state.complaints[0].id;
      saveState();
      renderAll();
      showToast('Demo data reset to default CP7 Showcase state.');
    });

    // Modal Controls
    document.querySelectorAll('[data-close-modal]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.getAttribute('data-close-modal');
        const m = document.getElementById(id);
        if (m) m.hidden = true;
        if (id === 'demo-video-modal') clearInterval(demoTimer);
      });
    });

    document.getElementById('demo-play-toggle')?.addEventListener('click', (e) => {
      demoPlaying = !demoPlaying;
      e.target.textContent = demoPlaying ? '⏸ Pause' : '▶ Play';
    });

    document.querySelectorAll('.ds-tab').forEach((tab) => {
      tab.addEventListener('click', () => {
        demoScene = Number(tab.getAttribute('data-scene'));
        renderDemoScene();
      });
    });

    // Set initial spotlight
    setSpotlightStep('s1');
  }

  initEvents();
  renderAll();
})();

