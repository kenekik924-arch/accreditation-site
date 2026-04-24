/* ============================================================
   Accreditation Post Manager – Frontend Logic
   ============================================================ */

const API = '/posts';

// Elements
const form        = document.getElementById('postForm');
const titleInput  = document.getElementById('title');
const contentInput= document.getElementById('content');
const submitBtn   = document.getElementById('submitBtn');

const postsList   = document.getElementById('postsList');
const postsCount  = document.getElementById('postsCount');
const loadingEl   = document.getElementById('loading');
const emptyEl     = document.getElementById('empty');

const toastEl     = document.getElementById('toast');

// Edit modal
const modal       = document.getElementById('editModal');
const editForm    = document.getElementById('editForm');
const editId      = document.getElementById('editId');
const editTitle   = document.getElementById('editTitleInput');
const editContent = document.getElementById('editContentInput');
const saveEditBtn = document.getElementById('saveEditBtn');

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
    if (isNaN(d.getTime())) return '';
    return d.toLocaleString(undefined, {
        dateStyle: 'medium',
        timeStyle: 'short',
    });
}

let toastTimer = null;
function showToast(message, type = 'info') {
    toastEl.textContent = message;
    toastEl.className = `toast show ${type}`;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
        toastEl.classList.remove('show');
    }, 2800);
}

function setInvalid(input, invalid) {
    input.classList.toggle('invalid', invalid);
}

async function api(path, options = {}) {
    const res = await fetch(path, {
        headers: { 'Content-Type': 'application/json' },
        ...options,
    });
    let body = null;
    try { body = await res.json(); } catch (_) { /* no body */ }
    if (!res.ok) {
        const message = (body && body.error) || `Request failed (${res.status})`;
        throw new Error(message);
    }
    return body;
}

/* ---------- Rendering ---------- */

function renderPosts(posts) {
    postsCount.textContent = posts.length;

    if (!posts.length) {
        postsList.classList.add('hidden');
        emptyEl.classList.remove('hidden');
        return;
    }

    emptyEl.classList.add('hidden');
    postsList.classList.remove('hidden');
    postsList.innerHTML = posts.map(p => `
        <article class="post-card" data-id="${p.id}">
            <div class="post-head">
                <div class="post-title">${escapeHtml(p.title)}</div>
            </div>
            <div class="post-meta">${escapeHtml(formatDate(p.created_at))}</div>
            <div class="post-content">${escapeHtml(p.content)}</div>
            <div class="post-actions">
                <button class="btn btn-ghost btn-small" data-action="edit" data-id="${p.id}">Edit</button>
                <button class="btn btn-danger btn-small" data-action="delete" data-id="${p.id}">Delete</button>
            </div>
        </article>
    `).join('');
}

/* ---------- Actions ---------- */

async function loadPosts() {
    loadingEl.classList.remove('hidden');
    postsList.classList.add('hidden');
    emptyEl.classList.add('hidden');
    try {
        const posts = await api(API);
        renderPosts(posts || []);
    } catch (e) {
        showToast(e.message, 'error');
        renderPosts([]);
    } finally {
        loadingEl.classList.add('hidden');
    }
}

async function createPost(title, content) {
    const post = await api(API, {
        method: 'POST',
        body: JSON.stringify({ title, content }),
    });
    showToast('Post published', 'success');
    return post;
}

async function updatePost(id, title, content) {
    const post = await api(`${API}/${id}`, {
        method: 'PUT',
        body: JSON.stringify({ title, content }),
    });
    showToast('Post updated', 'success');
    return post;
}

async function deletePost(id) {
    await api(`${API}/${id}`, { method: 'DELETE' });
    showToast('Post deleted', 'success');
}

/* ---------- Event handlers ---------- */

// Create form submit
form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const title = titleInput.value.trim();
    const content = contentInput.value.trim();

    setInvalid(titleInput, !title);
    setInvalid(contentInput, !content);
    if (!title || !content) {
        showToast('Title and content are required', 'error');
        return;
    }

    submitBtn.disabled = true;
    try {
        await createPost(title, content);
        form.reset();
        setInvalid(titleInput, false);
        setInvalid(contentInput, false);
        await loadPosts();
    } catch (err) {
        showToast(err.message, 'error');
    } finally {
        submitBtn.disabled = false;
    }
});

// Delegated delete/edit
postsList.addEventListener('click', async (e) => {
    const btn = e.target.closest('button[data-action]');
    if (!btn) return;
    const id = btn.dataset.id;
    const action = btn.dataset.action;

    if (action === 'delete') {
        if (!confirm('Delete this post? This cannot be undone.')) return;
        btn.disabled = true;
        try {
            await deletePost(id);
            await loadPosts();
        } catch (err) {
            showToast(err.message, 'error');
            btn.disabled = false;
        }
    } else if (action === 'edit') {
        openEditModal(id);
    }
});

/* ---------- Edit modal ---------- */

async function openEditModal(id) {
    // Grab the current values from the DOM (avoids an extra request)
    const card = postsList.querySelector(`.post-card[data-id="${id}"]`);
    if (!card) return;
    const currentTitle = card.querySelector('.post-title').textContent;
    const currentContent = card.querySelector('.post-content').textContent;

    editId.value = id;
    editTitle.value = currentTitle;
    editContent.value = currentContent;
    setInvalid(editTitle, false);
    setInvalid(editContent, false);

    modal.classList.remove('hidden');
    modal.setAttribute('aria-hidden', 'false');
    setTimeout(() => editTitle.focus(), 50);
}

function closeEditModal() {
    modal.classList.add('hidden');
    modal.setAttribute('aria-hidden', 'true');
}

modal.addEventListener('click', (e) => {
    if (e.target.matches('[data-close]')) closeEditModal();
});

document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !modal.classList.contains('hidden')) {
        closeEditModal();
    }
});

editForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const id = editId.value;
    const title = editTitle.value.trim();
    const content = editContent.value.trim();

    setInvalid(editTitle, !title);
    setInvalid(editContent, !content);
    if (!title || !content) {
        showToast('Title and content are required', 'error');
        return;
    }

    saveEditBtn.disabled = true;
    try {
        await updatePost(id, title, content);
        closeEditModal();
        await loadPosts();
    } catch (err) {
        showToast(err.message, 'error');
    } finally {
        saveEditBtn.disabled = false;
    }
});

// Initial load
loadPosts();
