/* DEVZONE Dashboard - notifications, toggles, charts, users
   - Fixed duplicate DOMContentLoaded blocks
   - Fixed theme toggle & sidebar toggle
   - Preserves custom ping, notifications, charts, users, settings
*/

document.addEventListener('DOMContentLoaded', () => {
    /* ---------------------- Mock data ---------------------- */
    const data = {
        users: [
            { id: 1, name: 'Ada Lovelace', email: 'ada@devzone.com', role: 'Admin', status: 'Active', joined: '2025-01-03' },
            { id: 2, name: 'Chinedu Okeke', email: 'chinedu@devzone.com', role: 'Developer', status: 'Active', joined: '2025-02-14' },
            { id: 3, name: 'Amaka Nnadi', email: 'amaka@devzone.com', role: 'Support', status: 'Active', joined: '2025-03-02' },
            { id: 4, name: 'Emeka Obi', email: 'emeka@devzone.com', role: 'Developer', status: 'Suspended', joined: '2025-03-30' },
            { id: 5, name: 'Lily Zhang', email: 'lily@devzone.com', role: 'Designer', status: 'Pending', joined: '2025-04-12' }
        ],
        transactions: [
            { id: 'TX1001', user: 'Ada Lovelace', amount: 220.5, type: 'payment', status: 'completed', date: '2025-10-15' },
            { id: 'TX1002', user: 'Chinedu Okeke', amount: 50.0, type: 'refund', status: 'pending', date: '2025-10-16' },
            { id: 'TX1003', user: 'Amaka Nnadi', amount: 320.0, type: 'payment', status: 'completed', date: '2025-10-17' },
            { id: 'TX1004', user: 'Emeka Obi', amount: 12.75, type: 'fee', status: 'completed', date: '2025-10-18' },
            { id: 'TX1005', user: 'Lily Zhang', amount: 75.0, type: 'payment', status: 'failed', date: '2025-10-19' }
        ],
        messages: [
            { id: 1, from: 'support@client.com', subject: 'Bug report', body: 'Found a bug in the signup flow', read: false, date: '2025-10-20' },
            { id: 2, from: 'hello@user.com', subject: 'Feature request', body: 'Can you add dark mode?', read: false, date: '2025-10-21' }
        ],
        revenue30: Array.from({ length: 30 }, () => Math.floor(200 + Math.random() * 800))
    };

    /* ---------------------- DOM helpers ---------------------- */
    const $ = (s) => document.querySelector(s);
    const $$ = (s) => Array.from(document.querySelectorAll(s));

    /* ---------------------- Theme & Sidebar Toggle ---------------------- */
    const body = document.body;
    const themeToggle = $('#themeToggle');
    const sidebarToggle = $('#sidebarToggle');
    const sidebar = document.querySelector('.sidebar');
    const THEME_KEY = 'devzone-theme';

    // Apply theme
    function applyTheme(mode) {
        if (mode === 'dark') {
            body.classList.add('dark');
            themeToggle.textContent = '☀️';
        } else {
            body.classList.remove('dark');
            themeToggle.textContent = '🌙';
        }
        localStorage.setItem(THEME_KEY, mode);
    }

    // Load saved theme
    const savedTheme = localStorage.getItem(THEME_KEY) || 'dark';
    applyTheme(savedTheme);

    // Theme toggle click
    themeToggle?.addEventListener('click', () => {
        const newMode = body.classList.contains('dark') ? 'light' : 'dark';
        applyTheme(newMode);
        showNotification('info', 'Theme', `Switched to ${newMode} mode`, 2000);
    });

    // Sidebar toggle click
    sidebarToggle?.addEventListener('click', () => {
        sidebar?.classList.toggle('hidden');
    });

    /* ---------------------- Notification System ---------------------- */
    const notifWrap = $('#notificationWrap');
    let audioCtx;
    function playCustomPing() {
        try {
            if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
            const ctx = audioCtx, o1 = ctx.createOscillator(), o2 = ctx.createOscillator(), gain = ctx.createGain(), filter = ctx.createBiquadFilter();
            o1.type = 'sine'; o2.type = 'sawtooth'; o1.frequency.value = 880; o2.frequency.value = 1320;
            filter.type = 'highpass'; filter.frequency.value = 400;
            o1.connect(filter); o2.connect(filter); filter.connect(gain); gain.connect(ctx.destination);
            const now = ctx.currentTime;
            gain.gain.setValueAtTime(0, now);
            gain.gain.linearRampToValueAtTime(0.18, now + 0.006);
            gain.gain.exponentialRampToValueAtTime(0.001, now + 0.45);
            o1.frequency.exponentialRampToValueAtTime(1320, now + 0.35);
            o2.frequency.exponentialRampToValueAtTime(1760, now + 0.35);
            o1.start(now); o2.start(now); o1.stop(now + 0.5); o2.stop(now + 0.5);
        } catch (e) { console.warn('Audio failed', e); }
    }

    function showNotification(type = 'info', title = '', message = '', duration = 4000) {
        if (!notifWrap) return;
        const el = document.createElement('div');
        el.className = `notification ${type}`;
        el.innerHTML = `<div class="content"><div class="title">${title}</div><div class="msg">${message}</div></div>`;
        notifWrap.appendChild(el);
        requestAnimationFrame(() => el.classList.add('show'));
        playCustomPing();
        setTimeout(() => el.remove(), duration);
    }

    /* ---------------------- Navigation ---------------------- */
    const sidebarItems = $$('nav ul li');
    function switchSection(targetId) {
        sidebarItems.forEach(li => li.classList.toggle('active', li.dataset.section === targetId));
        $$('.section').forEach(s => s.classList.toggle('active', s.id === targetId));
    }

    document.addEventListener('click', (e) => {
        const li = e.target.closest('nav ul li');
        if (li?.dataset?.section) switchSection(li.dataset.section);
    });

    /* ---------------------- Users ---------------------- */
    const usersTbody = $('#usersTable tbody');
    const addUserBtn = $('#addUserBtn');
    const addUserModal = $('#addUserModal');
    const addUserForm = $('#addUserForm');
    const closeAddUser = $('#closeAddUser');
    const userSearch = $('#userSearch');

    function statusClass(s) {
        s = s.toLowerCase();
        if (s.includes('active')) return 'active';
        if (s.includes('pend')) return 'pending';
        if (s.includes('suspend')) return 'suspended';
        return '';
    }

    function escapeHtml(s) {
        return s?.replace(/[&<>"']/g, (m) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m])) || '';
    }

    function renderUsers(list = data.users) {
        if (!usersTbody) return;
        usersTbody.innerHTML = '';
        list.forEach(u => {
            const tr = document.createElement('tr');
            tr.innerHTML = `
                <td>${escapeHtml(u.name)}</td>
                <td>${escapeHtml(u.email)}</td>
                <td>${escapeHtml(u.role)}</td>
                <td><span class="status ${statusClass(u.status)}">${escapeHtml(u.status)}</span></td>
                <td>${escapeHtml(u.joined)}</td>`;
            usersTbody.appendChild(tr);
        });
        $('#userCount').textContent = list.length;
    }

    addUserBtn?.addEventListener('click', () => addUserModal.classList.add('active'));
    closeAddUser?.addEventListener('click', () => addUserModal.classList.remove('active'));
    addUserForm?.addEventListener('submit', (e) => {
        e.preventDefault();
        const name = $('#newName').value.trim(), email = $('#newEmail').value.trim(), role = $('#newRole').value;
        if (!name || !email) return showNotification('warn', 'Add user', 'Name and email are required');
        data.users.unshift({ id: Date.now(), name, email, role, status: 'Active', joined: new Date().toISOString().split('T')[0] });
        renderUsers();
        addUserModal.classList.remove('active');
        showNotification('success', 'User added', `${name} added successfully`);
    });
    userSearch?.addEventListener('input', (e) => {
        const q = e.target.value.toLowerCase();
        renderUsers(data.users.filter(u => (u.name + u.email + u.role).toLowerCase().includes(q)));
    });

    /* ---------------------- Charts ---------------------- */
    let charts = {};
    function initCharts() {
        if (typeof Chart === 'undefined') return;
        const revCtx = $('#revenueChart')?.getContext('2d');
        const rolesCtx = $('#rolesChart')?.getContext('2d');
        const txCtx = $('#txTypeChart')?.getContext('2d');

        if (revCtx) {
            charts.revenue?.destroy();
            charts.revenue = new Chart(revCtx, {
                type: 'line',
                data: { labels: data.revenue30.map((_, i) => `Day ${i + 1}`), datasets: [{ data: data.revenue30, label: 'Revenue', fill: true }] },
                options: { plugins: { legend: { display: false } }, responsive: true }
            });
        }

        if (rolesCtx) {
            const roles = data.users.reduce((a, u) => { a[u.role] = (a[u.role] || 0) + 1; return a; }, {});
            charts.roles?.destroy();
            charts.roles = new Chart(rolesCtx, {
                type: 'doughnut',
                data: { labels: Object.keys(roles), datasets: [{ data: Object.values(roles) }] },
                options: { plugins: { legend: { position: 'bottom' } } }
            });
        }

        if (txCtx) {
            const txTypes = data.transactions.reduce((a, t) => { a[t.type] = (a[t.type] || 0) + 1; return a; }, {});
            charts.txType?.destroy();
            charts.txType = new Chart(txCtx, {
                type: 'bar',
                data: { labels: Object.keys(txTypes), datasets: [{ data: Object.values(txTypes) }] },
                options: { plugins: { legend: { display: false } } }
            });
        }
    }

    /* ---------------------- Boot ---------------------- */
    function boot() {
        renderUsers();
        initCharts();
        showNotification('success', 'Welcome', 'DEVZONE Dashboard Ready');
    }

    try { boot(); } catch (e) { console.error('Boot Error:', e); }

    // expose
    window.showNotification = showNotification;
});
