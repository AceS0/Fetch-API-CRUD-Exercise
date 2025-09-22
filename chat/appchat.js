// app.js — Brug async/await overalt, event delegation, og en lille UI-state (editingUserId)
const API_URL = 'https://jsonplaceholder.typicode.com/users';

let users = [];                 // lokal kopi af brugere (UI state)
let editingUserId = null;       // null = create mode, nummer = edit mode

// DOM references
const usersTable = document.getElementById('usersTable');
const userForm = document.getElementById('userForm');
const messages = document.getElementById('messages');
const submitBtn = document.getElementById('submitBtn');
const cancelEditBtn = document.getElementById('cancelEditBtn');
const formTitle = document.getElementById('formTitle');

const nameEl = document.getElementById('name');
const usernameEl = document.getElementById('username');
const emailEl = document.getElementById('email');
const phoneEl = document.getElementById('phone');
const websiteEl = document.getElementById('website');
const companyNameEl = document.getElementById('companyName');

document.addEventListener('DOMContentLoaded', init);

function init(){
  fetchUsers();                      // initial load
  usersTable.addEventListener('click', handleTableClick); // event delegation
  userForm.addEventListener('submit', handleFormSubmit);
  cancelEditBtn.addEventListener('click', () => {
    resetForm();
    showMessage('info', 'Redigering annulleret');
  });
}

/* ------------------ CRUD ------------------ */

async function fetchUsers(){
  try {
    const res = await fetch(API_URL);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    users = await res.json();
    renderUsers(users);
    showMessage('success', 'Brugere hentet.');
  } catch (err) {
    console.error(err);
    showMessage('error', 'Kunne ikke hente brugere. Tjek netværk eller API.');
  }
}

function renderUsers(list){
  // Hvis ingen brugere endnu
  if (!Array.isArray(list) || list.length === 0){
    usersTable.innerHTML = `<thead><tr>
      <th>Navn</th><th>Email</th><th>Telefon</th><th>Firma</th><th>Handling</th>
    </tr></thead><tbody><tr><td colspan="5" style="padding:14px">Ingen brugere at vise.</td></tr></tbody>`;
    return;
  }

  usersTable.innerHTML = `
    <thead>
      <tr>
        <th>Navn</th><th>Email</th><th>Telefon</th><th>Firma</th><th>Handling</th>
      </tr>
    </thead>
    <tbody>
      ${list.map(u => `
        <tr data-user-id="${u.id}">
          <td>${escapeHtml(u.name ?? '')}</td>
          <td>${escapeHtml(u.email ?? '')}</td>
          <td>${escapeHtml(u.phone ?? '')}</td>
          <td>${escapeHtml(u.company?.name ?? '')}</td>
          <td>
            <button class="edit-btn" type="button">Rediger</button>
            <button class="delete-btn" type="button">Slet</button>
          </td>
        </tr>
      `).join('')}
    </tbody>
  `;
}

// CREATE eller UPDATE
async function handleFormSubmit(e){
  e.preventDefault();

  const payload = {
    name: nameEl.value.trim(),
    username: usernameEl.value.trim(),
    email: emailEl.value.trim(),
    phone: phoneEl.value.trim(),
    website: websiteEl.value.trim(),
    company: { name: companyNameEl.value.trim() }
  };

  // Enkel validering
  if (!payload.name || !payload.email) {
    showMessage('error', 'Navn og email er påkrævet.');
    return;
  }

  try {
    if (editingUserId) {
      // Update (PATCH)
      const res = await fetch(`${API_URL}/${editingUserId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json; charset=UTF-8' },
        body: JSON.stringify(payload)
      });
      if (!res.ok) throw new Error(`Update fejlede: ${res.status}`);
      const updated = await res.json();

      // Opdater lokal array (JSONPlaceholder returnerer simulated svar)
      users = users.map(u => u.id == editingUserId ? { ...u, ...updated, company: { ...(u.company||{}), name: payload.company.name } } : u);
      renderUsers(users);
      resetForm();
      showMessage('success', 'Bruger opdateret.');
    } else {
      // Create (POST)
      const res = await fetch(API_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json; charset=UTF-8' },
        body: JSON.stringify(payload)
      });
      if (!res.ok) throw new Error(`Oprettelse fejlede: ${res.status}`);
      const created = await res.json();

      // API returnerer et id — brug det lokalt
      const toPush = { ...payload, id: created.id ?? Date.now() };
      users.push(toPush);
      renderUsers(users);
      userForm.reset();
      showMessage('success', 'Bruger oprettet.');
    }
  } catch (err) {
    console.error(err);
    showMessage('error', 'Noget gik galt under oprettelse/opdatering.');
  }
}

// DELETE
async function deleteUser(id){
  if (!confirm('Er du sikker på du vil slette denne bruger?')) return;

  try {
    const res = await fetch(`${API_URL}/${id}`, { method: 'DELETE' });
    if (!res.ok) throw new Error(`Sletning fejlede: ${res.status}`);
    users = users.filter(u => u.id != id);
    renderUsers(users);
    showMessage('success', 'Bruger slettet.');
    // Hvis vi var i edit-mode for denne bruger, ryd op
    if (editingUserId == id) resetForm();
  } catch (err) {
    console.error(err);
    showMessage('error', 'Kunne ikke slette bruger.');
  }
}

/* ------------------ UI / helpers ------------------ */

function handleTableClick(e){
  const btn = e.target.closest('button');
  if (!btn) return;
  const row = btn.closest('tr');
  if (!row) return;
  const id = row.dataset.userId;
  if (!id) return;

  if (btn.classList.contains('edit-btn')) {
    startEdit(Number(id));
  } else if (btn.classList.contains('delete-btn')) {
    deleteUser(Number(id));
  }
}

function startEdit(id){
  const user = users.find(u => u.id == id);
  if (!user) {
    showMessage('error', 'Bruger ikke fundet.');
    return;
  }
  editingUserId = id;
  formTitle.textContent = 'Rediger bruger';
  submitBtn.textContent = 'Opdater bruger';
  cancelEditBtn.classList.remove('hidden');

  // Fyld formfelter
  nameEl.value = user.name ?? '';
  usernameEl.value = user.username ?? '';
  emailEl.value = user.email ?? '';
  phoneEl.value = user.phone ?? '';
  websiteEl.value = user.website ?? '';
  companyNameEl.value = user.company?.name ?? '';
}

function resetForm(){
  editingUserId = null;
  userForm.reset();
  formTitle.textContent = 'Opret bruger';
  submitBtn.textContent = 'Opret bruger';
  cancelEditBtn.classList.add('hidden');
}

let msgTimeout = null;
function showMessage(type = 'info', text = ''){
  clearTimeout(msgTimeout);
  messages.innerHTML = `<div class="msg ${type}">${escapeHtml(text)}</div>`;
  msgTimeout = setTimeout(()=> {
    messages.innerHTML = '';
  }, 4000);
}

// Simple escape for indhold vi renderer i tabel (for at undgå XSS ved test)
function escapeHtml(unsafe){
  if (unsafe === undefined || unsafe === null) return '';
  return String(unsafe)
    .replaceAll('&','&amp;')
    .replaceAll('<','&lt;')
    .replaceAll('>','&gt;')
    .replaceAll('"','&quot;')
    .replaceAll("'",'&#039;');
}
