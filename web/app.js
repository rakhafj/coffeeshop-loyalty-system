const API_URL = document.body.dataset.apiUrl || '';
const TOKEN_KEY = 'tatido.token';
const TATIDO = 'TATIDO';

const els = {
  signIn: document.getElementById('view-masuk'),
  dashboard: document.getElementById('view-dashboard'),
  form: document.getElementById('form-masuk'),
  phone: document.getElementById('nomor_hp'),
  pin: document.getElementById('pin'),
  name: document.getElementById('nama'),
  nameLabel: document.getElementById('label-nama'),
  submit: document.getElementById('tombol-masuk'),
  signInError: document.getElementById('error-masuk'),
  memberName: document.getElementById('nama-member'),
  stamps: document.getElementById('stamps'),
  progress: document.getElementById('progres'),
  totalStamp: document.getElementById('total-stamp'),
  signOut: document.getElementById('tombol-keluar'),
  detail: document.getElementById('detail'),
};

/** The token lives in sessionStorage: gone when the tab closes (ADR-0010). */
const saveToken = (token) => sessionStorage.setItem(TOKEN_KEY, token);
const readToken = () => sessionStorage.getItem(TOKEN_KEY);
const clearToken = () => sessionStorage.removeItem(TOKEN_KEY);

async function callApi(action, fields = {}) {
  const body = new URLSearchParams({ action, ...fields }).toString();
  const response = await fetch(API_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body,
  });
  return response.json();
}

function showError(message) {
  els.signInError.textContent = message;
  els.signInError.hidden = !message;
}

function drawStamps(progress) {
  els.stamps.innerHTML = '';
  for (let i = 0; i < TATIDO.length; i += 1) {
    const box = document.createElement('span');
    box.className = i < progress ? 'stamp terisi' : 'stamp';
    box.textContent = TATIDO[i];
    els.stamps.appendChild(box);
  }
}

function showDashboard(profile) {
  els.memberName.textContent = profile.name || 'Member';
  drawStamps(profile.progress);
  els.progress.textContent = `${profile.progress} / ${TATIDO.length}`;
  els.totalStamp.textContent = String(profile.totalStamp);
  els.signIn.hidden = true;
  els.dashboard.hidden = false;
  els.detail.textContent = '';
}

function showSignIn() {
  els.dashboard.hidden = true;
  els.signIn.hidden = false;
  els.detail.textContent = '';
}

async function loadProfile() {
  const token = readToken();
  if (!token) {
    showSignIn();
    return;
  }

  try {
    const payload = await callApi('profile', { token });
    if (!payload.ok) {
      clearToken();
      showSignIn();
      showError(
        payload.error.code === 'INVALID_SESSION' ? payload.error.message : 'Tidak dapat memuat profil.'
      );
      return;
    }
    showDashboard(payload.data.profile);
  } catch (error) {
    showSignIn();
    showError('Tidak dapat menghubungi server.');
  }
}

els.form.addEventListener('submit', async (event) => {
  event.preventDefault();
  showError('');
  els.submit.disabled = true;

  const fields = {
    phone: els.phone.value,
    pin: els.pin.value,
    name: els.name.value,
  };

  try {
    const payload = await callApi('signIn', fields);

    if (!payload.ok) {
      if (payload.error.code === 'NAME_REQUIRED') {
        els.nameLabel.hidden = false;
        els.name.focus();
        showError('Nomor ini belum terdaftar. Isi nama untuk mendaftar.');
      } else {
        showError(payload.error.message);
      }
      return;
    }

    saveToken(payload.data.token);
    showDashboard(payload.data.profile);
    els.form.reset();
    els.nameLabel.hidden = false;
  } catch (error) {
    showError('Tidak dapat menghubungi server.');
  } finally {
    els.submit.disabled = false;
  }
});

els.signOut.addEventListener('click', () => {
  clearToken();
  els.form.reset();
  els.nameLabel.hidden = true;
  showSignIn();
});

loadProfile();
