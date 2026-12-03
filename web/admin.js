const API_URL = document.body.dataset.apiUrl || '';
const GOOGLE_CLIENT_ID = document.body.dataset.googleClientId || '';
const TATIDO = 'TATIDO';

const els = {
  gate: document.getElementById('view-gerbang'),
  panel: document.getElementById('view-panel'),
  buttonHost: document.getElementById('gsi-tombol'),
  gateError: document.getElementById('error-gerbang'),
  adminName: document.getElementById('nama-admin'),
  searchForm: document.getElementById('form-cari'),
  searchPhone: document.getElementById('cari-hp'),
  searchError: document.getElementById('error-cari'),
  memberCard: document.getElementById('kartu-member'),
  memberName: document.getElementById('member-nama'),
  memberPhone: document.getElementById('member-hp'),
  memberProgress: document.getElementById('member-progres'),
  memberStamps: document.getElementById('member-stamps'),
  recordForm: document.getElementById('form-catat'),
  amount: document.getElementById('jumlah'),
  recordError: document.getElementById('error-catat'),
  recordSuccess: document.getElementById('sukses-catat'),
  signOut: document.getElementById('tombol-keluar'),
  detail: document.getElementById('detail'),
};

/**
 * The ID token is held in memory only, never in storage.
 *
 * Unlike a Member session it is not a bearer credential we minted; it is
 * Google's token and it carries the full identity. Keeping it out of
 * sessionStorage means an XSS cannot read it back later (ADR-0002, ADR-0010).
 */
let idToken = '';
let selectedMember = null;

async function callApi(action, fields = {}) {
  const body = new URLSearchParams({ action, id_token: idToken, ...fields }).toString();
  const response = await fetch(API_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body,
  });
  return response.json();
}

function showError(el, message) {
  el.textContent = message;
  el.hidden = !message;
}

function drawStamps(progress) {
  els.memberStamps.innerHTML = '';
  for (let i = 0; i < TATIDO.length; i += 1) {
    const box = document.createElement('span');
    box.className = i < progress ? 'stamp terisi' : 'stamp';
    box.textContent = TATIDO[i];
    els.memberStamps.appendChild(box);
  }
}

function renderMember(member) {
  selectedMember = member;
  els.memberCard.hidden = false;
  els.memberName.textContent = member.name || '—';
  els.memberPhone.textContent = member.phone;
  els.memberProgress.textContent = `${member.progress} / ${TATIDO.length} · ${member.totalStamp} stamp`;
  drawStamps(member.progress);
}

// --- Google sign-in ---------------------------------------------------------

async function handleCredential(response) {
  idToken = response.credential;

  const payload = await callApi('adminMe');
  if (!payload.ok) {
    idToken = '';
    showError(
      els.gateError,
      payload.error.code === 'ADMIN_NOT_REGISTERED' || payload.error.code === 'ADMIN_INACTIVE'
        ? 'Akun ini tidak punya akses admin.'
        : payload.error.message
    );
    return;
  }

  showError(els.gateError, '');
  els.gate.hidden = true;
  els.panel.hidden = false;
  els.adminName.textContent = payload.data.admin.name || payload.data.admin.email;
}

/**
 * Render the Google button, waiting for the GSI client if needed.
 *
 * The GSI script is loaded with `async defer`, so it frequently finishes after
 * this module runs. Calling the renderer once at startup therefore raced the
 * script and left the page showing "not configured" forever, even though the
 * client ID was present. Retrying on load and on a short timer removes the race.
 */
function renderWhenReady(attempt = 0) {
  if (!GOOGLE_CLIENT_ID) {
    showError(
      els.gateError,
      'GOOGLE_CLIENT_ID belum diisi pada halaman ini, jadi tombol Google tidak bisa tampil.'
    );
    return;
  }

  if (window.google && window.google.accounts && window.google.accounts.id) {
    showError(els.gateError, '');
    window.google.accounts.id.initialize({
      client_id: GOOGLE_CLIENT_ID,
      callback: handleCredential,
    });
    window.google.accounts.id.renderButton(els.buttonHost, {
      theme: 'outline',
      size: 'large',
      text: 'signin_with',
    });
    return;
  }

  if (attempt >= 40) {
    showError(els.gateError, 'Tombol Google gagal dimuat. Muat ulang halaman.');
    return;
  }

  setTimeout(() => renderWhenReady(attempt + 1), 250);
}

// --- search and record ------------------------------------------------------

els.searchForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  showError(els.searchError, '');
  els.memberCard.hidden = true;

  try {
    const payload = await callApi('findMember', { phone: els.searchPhone.value });

    if (!payload.ok) {
      showError(
        els.searchError,
        payload.error.code === 'MEMBER_NOT_FOUND'
          ? 'Tidak ada member dengan nomor itu.'
          : payload.error.message
      );
      return;
    }

    renderMember(payload.data.member);
  } catch (error) {
    showError(els.searchError, 'Tidak dapat menghubungi server.');
  }
});

els.recordForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  showError(els.recordError, '');
  els.recordSuccess.hidden = true;

  if (!selectedMember) return;

  try {
    const payload = await callApi('recordPurchase', {
      member_id: selectedMember.memberId,
      amount: els.amount.value,
    });

    if (!payload.ok) {
      showError(els.recordError, payload.error.message);
      return;
    }

    renderMember(payload.data.member);
    els.recordSuccess.textContent = `Tercatat. Huruf baru: ${payload.data.letters.join(' ')}`;
    els.recordSuccess.hidden = false;
    els.amount.value = '1';
  } catch (error) {
    showError(els.recordError, 'Tidak dapat menghubungi server.');
  }
});

els.signOut.addEventListener('click', () => {
  idToken = '';
  selectedMember = null;
  els.searchForm.reset();
  els.recordForm.reset();
  els.memberCard.hidden = true;
  els.panel.hidden = true;
  els.gate.hidden = false;
  if (window.google) window.google.accounts.id.disableAutoSelect();
});

renderWhenReady();
