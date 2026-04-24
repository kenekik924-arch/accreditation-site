/* Admin Panel — login + CRUD */

const loginView = document.getElementById('loginView');
const adminView = document.getElementById('adminView');

const loginForm  = document.getElementById('loginForm');
const loginUser  = document.getElementById('loginUser');
const loginPass  = document.getElementById('loginPass');
const loginCode  = document.getElementById('loginCode');
const loginBtn   = document.getElementById('loginBtn');
const loginError = document.getElementById('loginError');

const logoutBtn  = document.getElementById('logoutBtn');
const userBadge  = document.getElementById('userBadge');

const postForm    = document.getElementById('postForm');
const titleInput  = document.getElementById('title');
const contentInput= document.getElementById('content');
const submitBtn   = document.getElementById('submitBtn');

const postsList   = document.getElementById('postsList');
const postsCount  = document.getElementById('postsCount');
const loadingEl   = document.getElementById('loading');
const emptyEl     = document.getElementById('empty');

const toastEl     = document.getElementById('toast');
const toastBody   = document.getElementById('toastBody');

const editModalEl = document.getElementById('editModal');
const editForm    = document.getElementById('editForm');
const editId      = document.getElementById('editId');
const editTitle   = document.getElementById('editTitle');
const editContent = document.getElementById('editContent');
const saveEditBtn = document.getElementById('saveEditBtn');
const editModal   = new bootstrap.Modal(editModalEl);

/* ---------- Helpers ---------- */

function escapeHtml(str) {
    return String(str ?? '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#039;');
}
function formatDate(iso) {
    if (!iso) return '';
    const d = new Date(iso);
    return isNaN(d.getTime()) ? '' : d.toLocaleString('mn-MN', {
        dateStyle: 'medium', timeStyle: 'short'
    });
}
function showToast(msg, type = 'dark') {
    toastBody.textContent = msg;
    toastEl.className = `toast align-items-center text-white border-0 bg-${type}`;
    bootstrap.Toast.getOrCreateInstance(toastEl, { delay: 2500 }).show();
}

async function api(path, options = {}) {
    const res = await fetch(path, {
        headers: { 'Content-Type': 'application/json' },
        credentials: 'same-origin',
        ...options,
    });
    let body = null;
    try { body = await res.json(); } catch (_) {}
    if (res.status === 401) {
        showLogin();
        throw new Error((body && body.error) || 'Нэвтрэх шаардлагатай');
    }
    if (!res.ok) {
        throw new Error((body && body.error) || `Алдаа (${res.status})`);
    }
    return body;
}

/* ---------- Auth state ---------- */

function showLogin() {
    loginView.classList.remove('d-none');
    adminView.classList.add('d-none');
    logoutBtn.classList.add('d-none');
    userBadge.classList.add('d-none');
    loginUser.focus();
}
function showAdmin(username) {
    loginView.classList.add('d-none');
    adminView.classList.remove('d-none');
    logoutBtn.classList.remove('d-none');
    userBadge.textContent = username || 'admin';
    userBadge.classList.remove('d-none');
    loadPosts();
}

async function checkAuth() {
    try {
        const me = await api('/api/me');
        if (me.authenticated) showAdmin(me.username);
        else showLogin();
    } catch (_) {
        showLogin();
    }
}

loginForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    loginError.classList.add('d-none');
    const username = loginUser.value.trim();
    const password = loginPass.value;
    const code     = loginCode.value.trim();
    if (!username || !password || !code) {
        loginError.textContent = 'Талбаруудыг бүрэн бөглөнө үү.';
        loginError.classList.remove('d-none');
        return;
    }
    loginBtn.disabled = true;
    try {
        const res = await fetch('/api/login', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ username, password, code }),
        });
        const body = await res.json();
        if (!res.ok) throw new Error(body.error || 'Нэвтрэхэд алдаа гарлаа');
        showToast('Амжилттай нэвтэрлээ', 'success');
        loginForm.reset();
        showAdmin(body.username);
    } catch (err) {
        loginError.textContent = err.message;
        loginError.classList.remove('d-none');
    } finally {
        loginBtn.disabled = false;
    }
});

logoutBtn.addEventListener('click', async () => {
    try { await api('/api/logout', { method: 'POST' }); } catch (_) {}
    showToast('Системээс гарлаа', 'dark');
    showLogin();
});

/* ---------- Posts CRUD ---------- */

function renderPosts(posts) {
    postsCount.textContent = posts.length;

    if (!posts.length) {
        postsList.classList.add('d-none');
        emptyEl.classList.remove('d-none');
        return;
    }
    emptyEl.classList.add('d-none');
    postsList.classList.remove('d-none');
    postsList.innerHTML = posts.map(p => `
        <div class="post-card p-3" data-id="${p.id}">
            <div class="d-flex justify-content-between align-items-start gap-2 mb-1">
                <h6 class="mb-0 post-title">${escapeHtml(p.title)}</h6>
            </div>
            <div class="post-meta mb-2">${escapeHtml(formatDate(p.created_at))}</div>
            <div class="post-content mb-3">${escapeHtml(p.content)}</div>
            <div class="d-flex gap-2">
                <button class="btn btn-sm btn-outline-primary" data-action="edit" data-id="${p.id}">Засах</button>
                <button class="btn btn-sm btn-outline-danger"  data-action="delete" data-id="${p.id}">Устгах</button>
            </div>
        </div>
    `).join('');
}

async function loadPosts() {
    loadingEl.classList.remove('d-none');
    postsList.classList.add('d-none');
    emptyEl.classList.add('d-none');
    try {
        const posts = await api('/posts');
        renderPosts(posts || []);
    } catch (err) {
        showToast(err.message, 'danger');
        renderPosts([]);
    } finally {
        loadingEl.classList.add('d-none');
    }
}

// Create
postForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const title = titleInput.value.trim();
    const content = contentInput.value.trim();
    titleInput.classList.toggle('is-invalid', !title);
    contentInput.classList.toggle('is-invalid', !content);
    if (!title || !content) {
        showToast('Гарчиг болон агуулгыг бөглөнө үү', 'danger');
        return;
    }
    submitBtn.disabled = true;
    try {
        await api('/posts', {
            method: 'POST',
            body: JSON.stringify({ title, content }),
        });
        showToast('Мэдээ нийтлэгдлээ', 'success');
        postForm.reset();
        titleInput.classList.remove('is-invalid');
        contentInput.classList.remove('is-invalid');
        await loadPosts();
    } catch (err) {
        showToast(err.message, 'danger');
    } finally {
        submitBtn.disabled = false;
    }
});

// Edit / Delete delegated
postsList.addEventListener('click', async (e) => {
    const btn = e.target.closest('button[data-action]');
    if (!btn) return;
    const id = btn.dataset.id;
    const action = btn.dataset.action;

    if (action === 'delete') {
        if (!confirm('Энэ мэдээг устгах уу?')) return;
        btn.disabled = true;
        try {
            await api(`/posts/${id}`, { method: 'DELETE' });
            showToast('Мэдээ устлаа', 'success');
            await loadPosts();
        } catch (err) {
            showToast(err.message, 'danger');
            btn.disabled = false;
        }
    } else if (action === 'edit') {
        const card = postsList.querySelector(`.post-card[data-id="${id}"]`);
        editId.value = id;
        editTitle.value = card.querySelector('.post-title').textContent;
        editContent.value = card.querySelector('.post-content').textContent;
        editModal.show();
    }
});

editForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const id = editId.value;
    const title = editTitle.value.trim();
    const content = editContent.value.trim();
    editTitle.classList.toggle('is-invalid', !title);
    editContent.classList.toggle('is-invalid', !content);
    if (!title || !content) return;

    saveEditBtn.disabled = true;
    try {
        await api(`/posts/${id}`, {
            method: 'PUT',
            body: JSON.stringify({ title, content }),
        });
        showToast('Мэдээ шинэчлэгдлээ', 'success');
        editModal.hide();
        await loadPosts();
    } catch (err) {
        showToast(err.message, 'danger');
    } finally {
        saveEditBtn.disabled = false;
    }
});

// Start
checkAuth();
