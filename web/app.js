const API_URL = document.body.dataset.apiUrl || '';

const els = {
  status: document.getElementById('status'),
  cycle: document.getElementById('cycle'),
  sheets: document.getElementById('sheets'),
  detail: document.getElementById('detail'),
  refresh: document.getElementById('refresh'),
};

async function callApi(action) {
  const init = action
    ? {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({ action }).toString(),
      }
    : { method: 'GET' };

  const response = await fetch(API_URL, init);
  return response.json();
}

function render(payload) {
  if (!payload.ok) {
    els.status.textContent = 'Gagal';
    els.detail.textContent = `${payload.error.code}: ${payload.error.message}`;
    els.cycle.textContent = '—';
    els.sheets.textContent = '—';
    return;
  }

  const data = payload.data;
  els.status.textContent = 'Terhubung';
  els.cycle.textContent = data.cycle.split('').join(' · ');
  els.sheets.textContent = data.sheetsReady
    ? `siap (${data.sheets.length} sheet)`
    : `belum siap: ${data.missingSheets.join(', ')}`;
  els.detail.textContent = `Diperiksa ${data.checkedAt} · id ${data.requestId.slice(0, 8)}`;
}

async function check() {
  els.status.textContent = 'Menghubungi server…';
  els.detail.textContent = '';

  if (!API_URL) {
    els.status.textContent = 'Belum dikonfigurasi';
    els.detail.textContent =
      'Isi atribut data-api-url pada <body> dengan URL deployment Apps Script.';
    return;
  }

  try {
    render(await callApi(null));
  } catch (error) {
    els.status.textContent = 'Tidak dapat dihubungi';
    els.detail.textContent = String(error);
  }
}

els.refresh.addEventListener('click', check);
check();
