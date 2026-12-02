const API_URL = document.body.dataset.apiUrl || '';
const TOKEN_KEY = 'tatido.token';
const TATIDO = 'TATIDO';

const els = {
  masuk: document.getElementById('view-masuk'),
  dashboard: document.getElementById('view-dashboard'),
  form: document.getElementById('form-masuk'),
  nomor: document.getElementById('nomor_hp'),
  pin: document.getElementById('pin'),
  nama: document.getElementById('nama'),
  labelNama: document.getElementById('label-nama'),
  tombolMasuk: document.getElementById('tombol-masuk'),
  errorMasuk: document.getElementById('error-masuk'),
  namaMember: document.getElementById('nama-member'),
  stamps: document.getElementById('stamps'),
  progres: document.getElementById('progres'),
  totalStamp: document.getElementById('total-stamp'),
  keluar: document.getElementById('tombol-keluar'),
  detail: document.getElementById('detail'),
};

/** Token disimpan di sessionStorage: hilang saat tab ditutup (ADR-0010). */
const simpanToken = (token) => sessionStorage.setItem(TOKEN_KEY, token);
const ambilToken = () => sessionStorage.getItem(TOKEN_KEY);
const hapusToken = () => sessionStorage.removeItem(TOKEN_KEY);

async function callApi(action, fields = {}) {
  const body = new URLSearchParams({ action, ...fields }).toString();
  const response = await fetch(API_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body,
  });
  return response.json();
}

function tampilkanError(pesan) {
  els.errorMasuk.textContent = pesan;
  els.errorMasuk.hidden = !pesan;
}

function gambarStamps(progres) {
  els.stamps.innerHTML = '';
  for (let i = 0; i < TATIDO.length; i += 1) {
    const kotak = document.createElement('span');
    kotak.className = i < progres ? 'stamp terisi' : 'stamp';
    kotak.textContent = TATIDO[i];
    els.stamps.appendChild(kotak);
  }
}

function tampilkanDashboard(profil) {
  els.namaMember.textContent = profil.nama || 'Member';
  gambarStamps(profil.progres);
  els.progres.textContent = `${profil.progres} / ${TATIDO.length}`;
  els.totalStamp.textContent = String(profil.totalStamp);
  els.masuk.hidden = true;
  els.dashboard.hidden = false;
  els.detail.textContent = '';
}

function tampilkanMasuk() {
  els.dashboard.hidden = true;
  els.masuk.hidden = false;
  els.detail.textContent = '';
}

async function muatProfil() {
  const token = ambilToken();
  if (!token) {
    tampilkanMasuk();
    return;
  }

  try {
    const payload = await callApi('profil', { token });
    if (!payload.ok) {
      hapusToken();
      tampilkanMasuk();
      tampilkanError(
        payload.error.code === 'SESI_TIDAK_VALID'
          ? payload.error.message
          : 'Tidak dapat memuat profil.'
      );
      return;
    }
    tampilkanDashboard(payload.data.profil);
  } catch (error) {
    tampilkanMasuk();
    tampilkanError('Tidak dapat menghubungi server.');
  }
}

els.form.addEventListener('submit', async (event) => {
  event.preventDefault();
  tampilkanError('');
  els.tombolMasuk.disabled = true;

  const fields = {
    nomor_hp: els.nomor.value,
    pin: els.pin.value,
    nama: els.nama.value,
  };

  try {
    const payload = await callApi('masuk', fields);

    if (!payload.ok) {
      if (payload.error.code === 'NAMA_WAJIB') {
        els.labelNama.hidden = false;
        els.nama.focus();
        tampilkanError('Nomor ini belum terdaftar. Isi nama untuk mendaftar.');
      } else {
        tampilkanError(payload.error.message);
      }
      return;
    }

    simpanToken(payload.data.token);
    tampilkanDashboard(payload.data.profil);
    els.form.reset();
    els.labelNama.hidden = false;
  } catch (error) {
    tampilkanError('Tidak dapat menghubungi server.');
  } finally {
    els.tombolMasuk.disabled = false;
  }
});

els.keluar.addEventListener('click', () => {
  hapusToken();
  els.form.reset();
  els.labelNama.hidden = true;
  tampilkanMasuk();
});

muatProfil();
