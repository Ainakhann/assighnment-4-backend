// Simple Vanilla JS client to test every API endpoint and Socket.IO chat

let authToken = localStorage.getItem('jwt_token') || '';
let currentUser = JSON.parse(localStorage.getItem('current_user') || 'null');
let socket = null;

// DOM Elements
const sessionStatus = document.getElementById('sessionStatus');
const logoutBtn = document.getElementById('logoutBtn');
const tokenDisplay = document.getElementById('tokenDisplay');
const apiLog = document.getElementById('apiLog');
const profileResult = document.getElementById('profileResult');
const notesList = document.getElementById('notesList');
const chatMessages = document.getElementById('chatMessages');
const chatStatus = document.getElementById('chatStatus');
const typingIndicator = document.getElementById('typingIndicator');
const adminOutput = document.getElementById('adminOutput');

function logResponse(label, status, data) {
  const formatted = `[${new Date().toLocaleTimeString()}] ${label} -> HTTP ${status}\n${JSON.stringify(data, null, 2)}`;
  apiLog.textContent = formatted;
}

function updateSessionUI() {
  if (authToken && currentUser) {
    sessionStatus.textContent = `Logged in as ${currentUser.username} (${currentUser.role})`;
    logoutBtn.classList.remove('hidden');
    tokenDisplay.textContent = authToken;
  } else {
    sessionStatus.textContent = 'Not logged in';
    logoutBtn.classList.add('hidden');
    tokenDisplay.textContent = 'None';
  }
}

async function apiRequest(url, options = {}, includeAuth = true) {
  const headers = { 'Content-Type': 'application/json', ...(options.headers || {}) };
  if (includeAuth && authToken) {
    headers.Authorization = `Bearer ${authToken}`;
  }

  const response = await fetch(url, { ...options, headers });
  const data = await response.json();
  return { status: response.status, ok: response.ok, data };
}

// 1. Register
document.getElementById('registerForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  const username = document.getElementById('regUsername').value;
  const email = document.getElementById('regEmail').value;
  const password = document.getElementById('regPassword').value;

  const res = await apiRequest(
    '/api/auth/register',
    {
      method: 'POST',
      body: JSON.stringify({ username, email, password }),
    },
    false
  );

  logResponse('POST /api/auth/register', res.status, res.data);
  if (res.ok) {
    e.target.reset();
    alert('Registration successful! You can now log in.');
  } else {
    alert(res.data.message || 'Registration failed');
  }
});

// 2. Login
document.getElementById('loginForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  const email = document.getElementById('loginEmail').value;
  const password = document.getElementById('loginPassword').value;

  const res = await apiRequest(
    '/api/auth/login',
    {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    },
    false
  );

  logResponse('POST /api/auth/login', res.status, res.data);
  if (res.ok) {
    authToken = res.data.token;
    currentUser = res.data.user;
    localStorage.setItem('jwt_token', authToken);
    localStorage.setItem('current_user', JSON.stringify(currentUser));
    updateSessionUI();
    loadNotes();
  } else {
    alert(res.data.message || 'Login failed');
  }
});

// Logout
logoutBtn.addEventListener('click', () => {
  authToken = '';
  currentUser = null;
  localStorage.removeItem('jwt_token');
  localStorage.removeItem('current_user');
  if (socket) {
    socket.disconnect();
    socket = null;
  }
  chatStatus.textContent = 'Disconnected';
  chatStatus.classList.remove('connected');
  notesList.innerHTML = '';
  profileResult.textContent = 'Logged out.';
  updateSessionUI();
});

// 3. Profile Routes
document.getElementById('getProfileBtn').addEventListener('click', async () => {
  const res = await apiRequest('/api/users/profile');
  logResponse('GET /api/users/profile', res.status, res.data);
  profileResult.textContent = JSON.stringify(res.data, null, 2);
});

document.getElementById('testNoTokenBtn').addEventListener('click', async () => {
  const res = await apiRequest('/api/users/profile', {}, false);
  logResponse('GET /api/users/profile (No Token)', res.status, res.data);
  profileResult.textContent = `HTTP ${res.status}: ${res.data.message}`;
});

// 4. Notes CRUD
const editingNoteId = document.getElementById('editingNoteId');
const noteTitleInput = document.getElementById('noteTitle');
const noteContentInput = document.getElementById('noteContent');
const saveNoteBtn = document.getElementById('saveNoteBtn');
const cancelEditBtn = document.getElementById('cancelEditBtn');

async function loadNotes() {
  if (!authToken) return;
  const res = await apiRequest('/api/notes');
  logResponse('GET /api/notes', res.status, res.data);

  notesList.innerHTML = '';
  if (!res.ok) return;

  if (res.data.notes.length === 0) {
    notesList.innerHTML = '<li class="system-msg">No notes yet. Create one above!</li>';
    return;
  }

  res.data.notes.forEach((note) => {
    const li = document.createElement('li');
    li.className = 'note-item';

    const info = document.createElement('div');
    const titleEl = document.createElement('strong');
    titleEl.textContent = note.title;
    const contentEl = document.createElement('p');
    contentEl.textContent = note.content;
    info.appendChild(titleEl);
    info.appendChild(contentEl);

    const actions = document.createElement('div');
    actions.className = 'note-actions';

    const editBtn = document.createElement('button');
    editBtn.className = 'btn btn-secondary';
    editBtn.textContent = 'Edit';
    editBtn.onclick = () => {
      editingNoteId.value = note._id;
      noteTitleInput.value = note.title;
      noteContentInput.value = note.content;
      saveNoteBtn.textContent = 'Update Note';
      cancelEditBtn.classList.remove('hidden');
    };

    const deleteBtn = document.createElement('button');
    deleteBtn.className = 'btn btn-danger';
    deleteBtn.textContent = 'Delete';
    deleteBtn.onclick = async () => {
      const delRes = await apiRequest(`/api/notes/${note._id}`, { method: 'DELETE' });
      logResponse(`DELETE /api/notes/${note._id}`, delRes.status, delRes.data);
      loadNotes();
    };

    actions.appendChild(editBtn);
    actions.appendChild(deleteBtn);
    li.appendChild(info);
    li.appendChild(actions);
    notesList.appendChild(li);
  });
}

document.getElementById('noteForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  const title = noteTitleInput.value;
  const content = noteContentInput.value;
  const id = editingNoteId.value;

  const url = id ? `/api/notes/${id}` : '/api/notes';
  const method = id ? 'PUT' : 'POST';

  const res = await apiRequest(url, {
    method,
    body: JSON.stringify({ title, content }),
  });

  logResponse(`${method} ${url}`, res.status, res.data);
  if (res.ok) {
    resetNoteForm();
    loadNotes();
  } else {
    alert(res.data.message || 'Note action failed');
  }
});

function resetNoteForm() {
  editingNoteId.value = '';
  noteTitleInput.value = '';
  noteContentInput.value = '';
  saveNoteBtn.textContent = 'Add Note';
  cancelEditBtn.classList.add('hidden');
}

cancelEditBtn.addEventListener('click', resetNoteForm);
document.getElementById('loadNotesBtn').addEventListener('click', loadNotes);

// 5. Real-Time Chat (Socket.IO)
const roomSelect = document.getElementById('roomSelect');

function appendChatMessage(htmlClass, text) {
  const div = document.createElement('div');
  div.className = htmlClass;
  div.textContent = text;
  chatMessages.appendChild(div);
  chatMessages.scrollTop = chatMessages.scrollHeight;
}

async function loadRoomHistory(room) {
  chatMessages.innerHTML = '';
  const res = await apiRequest(`/api/chat/messages?room=${encodeURIComponent(room)}`);
  if (res.ok && res.data.messages) {
    res.data.messages.forEach((msg) => {
      appendChatMessage(
        'chat-msg',
        `[${msg.senderName} (${msg.senderRole})]: ${msg.text}`
      );
    });
  }
}

document.getElementById('connectChatBtn').addEventListener('click', async () => {
  if (!authToken) {
    alert('Please login first to connect to real-time chat.');
    return;
  }

  if (socket) {
    socket.disconnect();
  }

  const selectedRoom = roomSelect.value;
  await loadRoomHistory(selectedRoom);

  socket = io({
    auth: { token: authToken },
  });

  socket.on('connect', () => {
    chatStatus.textContent = `Connected (#${selectedRoom})`;
    chatStatus.classList.add('connected');
    if (selectedRoom !== 'general') {
      socket.emit('joinRoom', selectedRoom);
    }
  });

  socket.on('connect_error', (err) => {
    chatStatus.textContent = `Error: ${err.message}`;
    chatStatus.classList.remove('connected');
  });

  socket.on('systemMessage', (msg) => {
    appendChatMessage('system-msg', `* ${msg.text}`);
  });

  socket.on('chatMessage', (msg) => {
    appendChatMessage(
      'chat-msg',
      `[${msg.senderName} (${msg.senderRole})]: ${msg.text}`
    );
  });

  let typingTimer = null;
  socket.on('userTyping', (data) => {
    typingIndicator.textContent = `${data.username} is typing...`;
    clearTimeout(typingTimer);
    typingTimer = setTimeout(() => {
      typingIndicator.textContent = '';
    }, 1500);
  });
});

roomSelect.addEventListener('change', async () => {
  const newRoom = roomSelect.value;
  if (socket && socket.connected) {
    await loadRoomHistory(newRoom);
    socket.emit('joinRoom', newRoom);
    chatStatus.textContent = `Connected (#${newRoom})`;
  }
});

document.getElementById('chatInput').addEventListener('input', () => {
  if (socket && socket.connected) {
    socket.emit('typing', { room: roomSelect.value });
  }
});

document.getElementById('chatForm').addEventListener('submit', (e) => {
  e.preventDefault();
  const input = document.getElementById('chatInput');
  const text = input.value.trim();

  if (!socket || !socket.connected) {
    alert('Click "Connect Chat" first.');
    return;
  }

  if (text) {
    socket.emit('chatMessage', { room: roomSelect.value, text });
    input.value = '';
  }
});

// 6. Admin RBAC Endpoints
async function testAdminEndpoint(endpoint) {
  const res = await apiRequest(endpoint);
  logResponse(`GET ${endpoint}`, res.status, res.data);
  adminOutput.textContent = `HTTP ${res.status}\n${JSON.stringify(res.data, null, 2)}`;
}

document.getElementById('adminUsersBtn').addEventListener('click', () => testAdminEndpoint('/api/admin/users'));
document.getElementById('adminNotesBtn').addEventListener('click', () => testAdminEndpoint('/api/admin/notes'));
document.getElementById('adminStatsBtn').addEventListener('click', () => testAdminEndpoint('/api/admin/stats'));

// Initialize UI on load
updateSessionUI();
if (authToken) {
  loadNotes();
}
