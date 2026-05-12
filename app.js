/* =====================================================
   ProduSys — app.js
   Frontend utama: Auth, Form, Navigasi, Utils
   ===================================================== */

/* ==============================================
   KONFIGURASI — Ganti URL_GAS dengan URL Web App
   Google Apps Script Anda setelah di-deploy
   ============================================== */
const CONFIG = {
  // Ganti nilai ini dengan URL Google Apps Script Anda!
  // Contoh: 'https://script.google.com/macros/s/AKfycb.../exec'
  GAS_URL: 'GANTI_DENGAN_URL_GOOGLE_APPS_SCRIPT_ANDA',
  // Untuk demo/testing lokal, gunakan data dummy
  USE_DEMO: true,
  DRAFT_KEY: 'produsys_draft',
  SESSION_KEY: 'produsys_session',
};

/* ==============================================
   DATA DEMO (digunakan saat USE_DEMO = true)
   Saat sudah terhubung ke GAS, hapus bagian ini
   ============================================== */
const DEMO_DATA = {
  users: [
    { id: 'U001', username: 'admin',    password: 'admin123', fullname: 'Administrator', role: 'admin',  status: 'active', lastLogin: '2025-05-10' },
    { id: 'U002', username: 'operator1',password: 'op123',    fullname: 'Budi Santoso',  role: 'user',   status: 'active', lastLogin: '2025-05-10' },
    { id: 'U003', username: 'operator2',password: 'op123',    fullname: 'Siti Rahayu',   role: 'user',   status: 'active', lastLogin: '2025-05-09' },
  ],
  laporan: [
    { id:'L001', timestamp:'2025-05-10 07:30', tanggal:'2025-05-10', shift:'Shift 1', operator:'Budi Santoso',   mesin:'Mesin A', produk:'Kantong PE',     target:1000, roll:50, pack:200, tonase:980,  kertasMurni:5,  kertasLaminasi:3, bruck:2,  curahPE:1, sampahPM:1,  totalRejectPM:12, bukaanRoll:4, sampahCC:2, bsTurunan:1, lipatan:1, totalRejectCC:8, downtime:30, keteranganDowntime:'Ganti pisau',   totalReject:20, persenReject:2.04, efisiensi:97.96, status:'Approved', userId:'U002' },
    { id:'L002', timestamp:'2025-05-10 15:30', tanggal:'2025-05-10', shift:'Shift 2', operator:'Siti Rahayu',   mesin:'Mesin B', produk:'Karung PP',      target:800,  roll:40, pack:160, tonase:760,  kertasMurni:8,  kertasLaminasi:4, bruck:3,  curahPE:2, sampahPM:2,  totalRejectPM:19, bukaanRoll:5, sampahCC:3, bsTurunan:2, lipatan:2, totalRejectCC:12, downtime:60, keteranganDowntime:'Mati listrik',  totalReject:31, persenReject:4.08, efisiensi:95.92, status:'Pending',  userId:'U003' },
    { id:'L003', timestamp:'2025-05-09 07:30', tanggal:'2025-05-09', shift:'Shift 1', operator:'Budi Santoso',   mesin:'Mesin A', produk:'Film BOPP',      target:1200, roll:60, pack:240, tonase:1180, kertasMurni:3,  kertasLaminasi:2, bruck:1,  curahPE:0, sampahPM:0,  totalRejectPM:6,  bukaanRoll:2, sampahCC:1, bsTurunan:0, lipatan:1, totalRejectCC:4,  downtime:0,  keteranganDowntime:'',              totalReject:10, persenReject:0.85, efisiensi:99.15, status:'Approved', userId:'U002' },
    { id:'L004', timestamp:'2025-05-09 15:30', tanggal:'2025-05-09', shift:'Shift 2', operator:'Siti Rahayu',   mesin:'Mesin C', produk:'Wrap Stretch',   target:600,  roll:30, pack:120, tonase:570,  kertasMurni:10, kertasLaminasi:5, bruck:4,  curahPE:2, sampahPM:3,  totalRejectPM:24, bukaanRoll:6, sampahCC:4, bsTurunan:3, lipatan:2, totalRejectCC:15, downtime:90, keteranganDowntime:'Perawatan rutin', totalReject:39, persenReject:6.84, efisiensi:93.16, status:'Rejected', userId:'U003' },
    { id:'L005', timestamp:'2025-05-08 07:30', tanggal:'2025-05-08', shift:'Shift 1', operator:'Budi Santoso',   mesin:'Mesin D', produk:'Label Laminasi', target:500,  roll:25, pack:100, tonase:490,  kertasMurni:2,  kertasLaminasi:1, bruck:1,  curahPE:0, sampahPM:0,  totalRejectPM:4,  bukaanRoll:1, sampahCC:1, bsTurunan:0, lipatan:0, totalRejectCC:2,  downtime:15, keteranganDowntime:'Penyesuaian mesin', totalReject:6, persenReject:1.22, efisiensi:98.78, status:'Approved', userId:'U002' },
  ]
};

/* ==============================================
   STATE APLIKASI GLOBAL
   ============================================== */
const App = {
  session: null,         // data user yang sedang login
  allLaporan: [],        // cache semua laporan
  charts: {},            // referensi chart.js instances
  editingId: null,       // ID laporan yang sedang diedit
  deleteId: null,        // ID laporan yang akan dihapus
  currentPage: null,     // halaman aktif
};

/* ==============================================
   INIT — Jalankan saat DOM siap
   ============================================== */
document.addEventListener('DOMContentLoaded', () => {
  simulateLoading();
});

function simulateLoading() {
  setTimeout(() => {
    document.getElementById('loadingScreen').style.opacity = '0';
    document.getElementById('loadingScreen').style.transition = 'opacity 0.5s';
    setTimeout(() => {
      document.getElementById('loadingScreen').classList.add('d-none');
      initApp();
    }, 500);
  }, 2000);
}

function initApp() {
  // Cek session yang tersimpan
  const saved = sessionStorage.getItem(CONFIG.SESSION_KEY);
  if (saved) {
    try {
      App.session = JSON.parse(saved);
      loadMainApp();
    } catch {
      showLoginPage();
    }
  } else {
    showLoginPage();
  }

  // Pasang event listeners
  setupLoginEvents();
  setupDarkMode();
  setupFormEvents();
  setupGlobalEvents();
}

/* ==============================================
   AUTH — Login & Logout
   ============================================== */
function showLoginPage() {
  document.getElementById('loginPage').classList.remove('d-none');
  document.getElementById('mainApp').classList.add('d-none');
}

function setupLoginEvents() {
  // Toggle password visibility
  document.getElementById('togglePassword').addEventListener('click', () => {
    const inp = document.getElementById('loginPassword');
    const icon = document.querySelector('#togglePassword i');
    if (inp.type === 'password') {
      inp.type = 'text';
      icon.className = 'fa fa-eye-slash';
    } else {
      inp.type = 'password';
      icon.className = 'fa fa-eye';
    }
  });

  // Form submit login
  document.getElementById('loginForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const username = document.getElementById('loginUsername').value.trim();
    const password = document.getElementById('loginPassword').value;
    const btnText    = document.querySelector('#btnLogin .btn-text');
    const btnLoading = document.querySelector('#btnLogin .btn-loading');
    const errEl      = document.getElementById('loginError');

    if (!username || !password) {
      showLoginError('Username dan password wajib diisi.');
      return;
    }

    btnText.classList.add('d-none');
    btnLoading.classList.remove('d-none');
    errEl.classList.add('d-none');

    try {
      const user = await apiLogin(username, password);
      App.session = user;
      sessionStorage.setItem(CONFIG.SESSION_KEY, JSON.stringify(user));
      loadMainApp();
    } catch (err) {
      showLoginError(err.message || 'Login gagal. Periksa username dan password.');
    } finally {
      btnText.classList.remove('d-none');
      btnLoading.classList.add('d-none');
    }
  });
}

function showLoginError(msg) {
  const el = document.getElementById('loginError');
  el.textContent = msg;
  el.classList.remove('d-none');
}

async function apiLogin(username, password) {
  // Mode demo: cek dari data lokal
  if (CONFIG.USE_DEMO) {
    await delay(800); // simulasi network
    const user = DEMO_DATA.users.find(u =>
      u.username.toLowerCase() === username.toLowerCase() &&
      u.password === password &&
      u.status === 'active'
    );
    if (!user) throw new Error('Username atau password salah.');
    const { password: _, ...safeUser } = user; // hapus password dari sesi
    return safeUser;
  }

  // Mode nyata: kirim ke Google Apps Script
  const res = await fetch(CONFIG.GAS_URL, {
    method: 'POST',
    body: JSON.stringify({ action: 'login', username, password }),
    headers: { 'Content-Type': 'text/plain' }, // GAS perlu text/plain untuk CORS
  });
  const data = await res.json();
  if (!data.success) throw new Error(data.message);
  return data.user;
}

function logout() {
  sessionStorage.removeItem(CONFIG.SESSION_KEY);
  App.session = null;
  App.allLaporan = [];
  // Hancurkan charts sebelum logout agar tidak memory leak
  Object.values(App.charts).forEach(c => { if (c) c.destroy(); });
  App.charts = {};
  document.getElementById('mainApp').classList.add('d-none');
  document.getElementById('loginPage').classList.remove('d-none');
  document.getElementById('loginForm').reset();
  showToast('Berhasil keluar.', 'info');
}

/* ==============================================
   MAIN APP — Navigasi & Layout
   ============================================== */
function loadMainApp() {
  const user = App.session;
  document.getElementById('loginPage').classList.add('d-none');
  document.getElementById('mainApp').classList.remove('d-none');

  // Set info user di navbar
  document.getElementById('userDisplayName').textContent = user.fullname || user.username;
  document.getElementById('userAvatar').textContent = (user.fullname || user.username)[0].toUpperCase();
  document.getElementById('userRoleBadge').textContent = user.role === 'admin' ? 'Admin' : 'Operator';

  // Bangun nav links berdasarkan role
  buildNavLinks(user.role);

  // Default halaman
  if (user.role === 'admin') {
    navigateTo('pageDashboard');
  } else {
    navigateTo('pageInput');
  }

  // Isi nama operator otomatis di form
  if (user.role === 'user') {
    document.getElementById('fOperator').value = user.fullname || user.username;
  }

  // Set tanggal hari ini
  document.getElementById('fTanggal').value = todayISO();

  // Load draft jika ada
  loadDraft();
}

function buildNavLinks(role) {
  const nav = document.getElementById('navLinks');
  const links = [];

  if (role === 'admin') {
    links.push({ page:'pageDashboard',    icon:'fa-chart-line',  label:'Dashboard' });
    links.push({ page:'pageInput',        icon:'fa-plus-circle', label:'Input Laporan' });
    links.push({ page:'pageLaporanAdmin', icon:'fa-list',        label:'Semua Laporan' });
    links.push({ page:'pageKelolUser',    icon:'fa-users-cog',   label:'Kelola User' });
  } else {
    links.push({ page:'pageInput',        icon:'fa-plus-circle', label:'Input Laporan' });
    links.push({ page:'pageLaporanSaya',  icon:'fa-file-alt',    label:'Laporan Saya' });
  }

  nav.innerHTML = links.map(l => `
    <li class="nav-item">
      <a class="nav-link" href="#" data-page="${l.page}" onclick="navigateTo('${l.page}'); return false;">
        <i class="fa ${l.icon}"></i>${l.label}
      </a>
    </li>
  `).join('');
}

function navigateTo(pageId) {
  // Sembunyikan semua page
  document.querySelectorAll('.page').forEach(p => p.classList.add('d-none'));
  // Tampilkan page yang dituju
  const target = document.getElementById(pageId);
  if (target) {
    target.classList.remove('d-none');
    App.currentPage = pageId;
  }

  // Update active state nav
  document.querySelectorAll('#navLinks .nav-link').forEach(l => {
    l.classList.toggle('active', l.dataset.page === pageId);
  });

  // Tutup navbar mobile
  const navCollapse = document.getElementById('navbarContent');
  if (navCollapse.classList.contains('show')) {
    bootstrap.Collapse.getInstance(navCollapse)?.hide();
  }

  // Load data sesuai halaman
  switch(pageId) {
    case 'pageDashboard':    loadDashboard(); break;
    case 'pageLaporanSaya':  loadLaporanSaya(); break;
    case 'pageLaporanAdmin': loadLaporanAdmin(); break;
    case 'pageKelolUser':    loadKelolUser(); break;
  }
}

/* ==============================================
   DARK MODE
   ============================================== */
function setupDarkMode() {
  const saved = localStorage.getItem('produsys_theme');
  if (saved === 'dark') applyDarkMode(true);

  ['darkModeToggle', 'darkModeToggleMobile'].forEach(id => {
    const btn = document.getElementById(id);
    if (btn) btn.addEventListener('click', () => {
      const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
      applyDarkMode(!isDark);
    });
  });
}

function applyDarkMode(dark) {
  document.documentElement.setAttribute('data-theme', dark ? 'dark' : 'light');
  localStorage.setItem('produsys_theme', dark ? 'dark' : 'light');
  // Update icon
  document.querySelectorAll('#darkModeToggle i, #darkModeToggleMobile i').forEach(i => {
    i.className = dark ? 'fa fa-sun' : 'fa fa-moon';
  });
  // Update chart colors jika ada
  updateChartTheme();
}

/* ==============================================
   FORM LAPORAN — Events & Kalkulasi
   ============================================== */
function setupFormEvents() {
  // Auto-kalkulasi reject PM
  document.querySelectorAll('.reject-pm').forEach(inp => {
    inp.addEventListener('input', calcRejectPM);
  });
  // Auto-kalkulasi reject CC
  document.querySelectorAll('.reject-cc').forEach(inp => {
    inp.addEventListener('input', calcRejectCC);
  });
  // Kalkulasi summary saat tonase berubah
  document.getElementById('fTonase').addEventListener('input', calcSummary);
  document.getElementById('fTarget').addEventListener('input', calcSummary);

  // Submit form laporan
  document.getElementById('formLaporan').addEventListener('submit', handleFormSubmit);

  // Reset form
  document.getElementById('btnReset').addEventListener('click', resetForm);

  // Save draft
  document.getElementById('btnSaveDraft').addEventListener('click', saveDraft);

  // Filter laporan saya
  document.getElementById('btnFilterSaya').addEventListener('click', loadLaporanSaya);
  document.getElementById('btnRefreshLaporanSaya').addEventListener('click', loadLaporanSaya);

  // Filter admin
  document.getElementById('btnFilterAdmin').addEventListener('click', loadLaporanAdmin);
  document.getElementById('btnRefreshLaporanAdmin').addEventListener('click', loadLaporanAdmin);
}

function calcRejectPM() {
  const ids = ['fKertasMurni','fKertasLaminasi','fBruck','fCurahPE','fSampahPM'];
  const total = ids.reduce((sum, id) => sum + (parseFloat(document.getElementById(id).value)||0), 0);
  document.getElementById('fTotalRejectPM').value = total.toFixed(2);
  calcSummary();
}

function calcRejectCC() {
  const ids = ['fBukaanRoll','fSampahCC','fBSTurunan','fLipatan'];
  const total = ids.reduce((sum, id) => sum + (parseFloat(document.getElementById(id).value)||0), 0);
  document.getElementById('fTotalRejectCC').value = total.toFixed(2);
  calcSummary();
}

function calcSummary() {
  const rejectPM  = parseFloat(document.getElementById('fTotalRejectPM').value)||0;
  const rejectCC  = parseFloat(document.getElementById('fTotalRejectCC').value)||0;
  const totalReject = rejectPM + rejectCC;
  const tonase    = parseFloat(document.getElementById('fTonase').value)||0;
  const target    = parseFloat(document.getElementById('fTarget').value)||0;
  const persenReject = tonase > 0 ? (totalReject / tonase * 100) : 0;
  const efisiensi    = target  > 0 ? Math.min((tonase / target * 100), 100) : 0;

  document.getElementById('summaryTotalReject').textContent = `${totalReject.toFixed(2)} kg`;
  document.getElementById('summaryPersenReject').textContent = `${persenReject.toFixed(2)}%`;
  document.getElementById('summaryEfisiensi').textContent = `${efisiensi.toFixed(2)}%`;
}

/* ==============================================
   SUBMIT FORM LAPORAN
   ============================================== */
async function handleFormSubmit(e) {
  e.preventDefault();
  const form = document.getElementById('formLaporan');
  if (!form.checkValidity()) {
    form.reportValidity();
    return;
  }

  const btn = document.getElementById('btnSubmit');
  btn.disabled = true;
  btn.innerHTML = '<i class="fa fa-spinner fa-spin me-2"></i>Menyimpan...';

  try {
    const data = collectFormData();
    if (App.editingId) {
      await apiEditLaporan(App.editingId, data);
      showToast('Laporan berhasil diperbarui!', 'success');
      App.editingId = null;
    } else {
      await apiTambahLaporan(data);
      showToast('Laporan berhasil dikirim!', 'success');
    }
    clearDraft();
    resetForm();

    // Redirect ke laporan saya / admin list
    setTimeout(() => {
      if (App.session.role === 'admin') navigateTo('pageLaporanAdmin');
      else navigateTo('pageLaporanSaya');
    }, 800);
  } catch (err) {
    showToast('Gagal menyimpan: ' + err.message, 'danger');
  } finally {
    btn.disabled = false;
    btn.innerHTML = '<i class="fa fa-paper-plane me-2"></i>Kirim Laporan';
  }
}

function collectFormData() {
  const rejectPM = parseFloat(document.getElementById('fTotalRejectPM').value)||0;
  const rejectCC = parseFloat(document.getElementById('fTotalRejectCC').value)||0;
  const totalReject = rejectPM + rejectCC;
  const tonase   = parseFloat(document.getElementById('fTonase').value)||0;
  const target   = parseFloat(document.getElementById('fTarget').value)||0;

  return {
    tanggal:          document.getElementById('fTanggal').value,
    shift:            document.getElementById('fShift').value,
    operator:         document.getElementById('fOperator').value,
    mesin:            document.getElementById('fMesin').value,
    produk:           document.getElementById('fProduk').value,
    target:           target,
    roll:             parseFloat(document.getElementById('fRoll').value)||0,
    pack:             parseFloat(document.getElementById('fPack').value)||0,
    tonase:           tonase,
    kertasMurni:      parseFloat(document.getElementById('fKertasMurni').value)||0,
    kertasLaminasi:   parseFloat(document.getElementById('fKertasLaminasi').value)||0,
    bruck:            parseFloat(document.getElementById('fBruck').value)||0,
    curahPE:          parseFloat(document.getElementById('fCurahPE').value)||0,
    sampahPM:         parseFloat(document.getElementById('fSampahPM').value)||0,
    totalRejectPM:    rejectPM,
    bukaanRoll:       parseFloat(document.getElementById('fBukaanRoll').value)||0,
    sampahCC:         parseFloat(document.getElementById('fSampahCC').value)||0,
    bsTurunan:        parseFloat(document.getElementById('fBSTurunan').value)||0,
    lipatan:          parseFloat(document.getElementById('fLipatan').value)||0,
    totalRejectCC:    rejectCC,
    downtime:         parseFloat(document.getElementById('fDowntime').value)||0,
    keteranganDowntime: document.getElementById('fKeteranganDowntime').value,
    totalReject:      totalReject,
    persenReject:     tonase > 0 ? +(totalReject/tonase*100).toFixed(4) : 0,
    efisiensi:        target  > 0 ? +Math.min(tonase/target*100,100).toFixed(4) : 0,
    status:           'Pending',
    userId:           App.session.id,
  };
}

function resetForm() {
  document.getElementById('formLaporan').reset();
  document.getElementById('fTanggal').value = todayISO();
  if (App.session?.role === 'user') {
    document.getElementById('fOperator').value = App.session.fullname || App.session.username;
  }
  document.getElementById('fTotalRejectPM').value = '0';
  document.getElementById('fTotalRejectCC').value = '0';
  document.getElementById('summaryTotalReject').textContent = '0 kg';
  document.getElementById('summaryPersenReject').textContent = '0%';
  document.getElementById('summaryEfisiensi').textContent = '0%';
  document.getElementById('summaryStatus').textContent = 'Draft';
  App.editingId = null;
  document.getElementById('btnSubmit').innerHTML = '<i class="fa fa-paper-plane me-2"></i>Kirim Laporan';
}

/* ==============================================
   DRAFT — Auto-save
   ============================================== */
// Auto-save setiap 30 detik
setInterval(() => {
  const page = document.getElementById('pageInput');
  if (page && !page.classList.contains('d-none')) saveDraft(true);
}, 30000);

function saveDraft(silent = false) {
  try {
    const draft = collectFormData();
    localStorage.setItem(CONFIG.DRAFT_KEY, JSON.stringify(draft));
    if (!silent) {
      document.getElementById('draftBadge').style.display = 'inline';
      showToast('Draft tersimpan', 'info');
    }
  } catch {}
}

function loadDraft() {
  try {
    const raw = localStorage.getItem(CONFIG.DRAFT_KEY);
    if (!raw) return;
    const d = JSON.parse(raw);
    if (d.tanggal) document.getElementById('fTanggal').value = d.tanggal;
    if (d.shift)   document.getElementById('fShift').value   = d.shift;
    if (d.mesin)   document.getElementById('fMesin').value   = d.mesin;
    if (d.produk)  document.getElementById('fProduk').value  = d.produk;
    if (d.target)  document.getElementById('fTarget').value  = d.target;
    // ... dst
    document.getElementById('draftBadge').style.display = 'inline';
  } catch {}
}

function clearDraft() {
  localStorage.removeItem(CONFIG.DRAFT_KEY);
  document.getElementById('draftBadge').style.display = 'none';
}

/* ==============================================
   API CALLS — Laporan
   ============================================== */
async function apiTambahLaporan(data) {
  if (CONFIG.USE_DEMO) {
    await delay(600);
    const newId = 'L' + String(DEMO_DATA.laporan.length + 1).padStart(3,'0');
    DEMO_DATA.laporan.unshift({
      id: newId,
      timestamp: new Date().toLocaleString('id-ID'),
      ...data,
    });
    return { success: true };
  }
  return await gasPost({ action:'tambahLaporan', data });
}

async function apiEditLaporan(id, data) {
  if (CONFIG.USE_DEMO) {
    await delay(500);
    const idx = DEMO_DATA.laporan.findIndex(l => l.id === id);
    if (idx >= 0) Object.assign(DEMO_DATA.laporan[idx], data);
    return { success: true };
  }
  return await gasPost({ action:'editLaporan', id, data });
}

async function apiHapusLaporan(id) {
  if (CONFIG.USE_DEMO) {
    await delay(400);
    DEMO_DATA.laporan = DEMO_DATA.laporan.filter(l => l.id !== id);
    return { success: true };
  }
  return await gasPost({ action:'hapusLaporan', id });
}

async function apiApproval(id, status) {
  if (CONFIG.USE_DEMO) {
    await delay(400);
    const l = DEMO_DATA.laporan.find(l => l.id === id);
    if (l) l.status = status;
    return { success: true };
  }
  return await gasPost({ action:'approval', id, status });
}

async function apiGetLaporan(filter = {}) {
  if (CONFIG.USE_DEMO) {
    await delay(400);
    let list = [...DEMO_DATA.laporan];
    if (filter.userId)    list = list.filter(l => l.userId === filter.userId);
    if (filter.tanggalDari) list = list.filter(l => l.tanggal >= filter.tanggalDari);
    if (filter.tanggalSampai) list = list.filter(l => l.tanggal <= filter.tanggalSampai);
    if (filter.shift)     list = list.filter(l => l.shift === filter.shift);
    if (filter.mesin)     list = list.filter(l => l.mesin === filter.mesin);
    if (filter.status)    list = list.filter(l => l.status === filter.status);
    return list;
  }
  return await gasGet({ action:'getLaporan', ...filter });
}

async function gasPost(payload) {
  const res = await fetch(CONFIG.GAS_URL, {
    method: 'POST',
    body: JSON.stringify(payload),
    headers: { 'Content-Type': 'text/plain' },
  });
  const data = await res.json();
  if (!data.success) throw new Error(data.message || 'Terjadi kesalahan');
  return data;
}

async function gasGet(params) {
  const qs = new URLSearchParams(params).toString();
  const res = await fetch(`${CONFIG.GAS_URL}?${qs}`);
  const data = await res.json();
  if (!data.success) throw new Error(data.message || 'Terjadi kesalahan');
  return data.data;
}

/* ==============================================
   REALTIME SEARCH — DataTables sudah handle ini
   Tambahan: search manual untuk tabel sederhana
   ============================================== */
function setupRealtimeSearch(inputId, tableBodyId, colCount) {
  const inp = document.getElementById(inputId);
  if (!inp) return;
  inp.addEventListener('input', () => {
    const q = inp.value.toLowerCase();
    document.querySelectorAll(`#${tableBodyId} tr`).forEach(tr => {
      tr.style.display = tr.textContent.toLowerCase().includes(q) ? '' : 'none';
    });
  });
}

/* ==============================================
   LAPORAN SAYA (User)
   ============================================== */
async function loadLaporanSaya() {
  const tbody = document.getElementById('tableLaporanSayaBody');
  tbody.innerHTML = '<tr><td colspan="9" class="text-center py-3"><i class="fa fa-spinner fa-spin me-2"></i>Memuat...</td></tr>';

  const filter = {
    userId:       App.session.id,
    tanggalDari:  document.getElementById('filterSayaTanggalDari').value,
    tanggalSampai:document.getElementById('filterSayaTanggalSampai').value,
    shift:        document.getElementById('filterSayaShift').value,
  };

  try {
    const list = await apiGetLaporan(filter);
    renderTableSaya(list);
  } catch (err) {
    tbody.innerHTML = `<tr><td colspan="9" class="text-center text-danger py-3">${err.message}</td></tr>`;
  }
}

function renderTableSaya(list) {
  const tbody = document.getElementById('tableLaporanSayaBody');
  if (!list.length) {
    tbody.innerHTML = '<tr><td colspan="9" class="text-center text-muted py-4">Belum ada laporan.</td></tr>';
    return;
  }
  tbody.innerHTML = list.map(l => `
    <tr>
      <td>${formatDate(l.tanggal)}</td>
      <td><span class="badge bg-secondary">${l.shift}</span></td>
      <td>${l.mesin}</td>
      <td>${l.produk}</td>
      <td>${l.tonase} kg</td>
      <td>${l.totalReject} kg</td>
      <td>${l.efisiensi}%</td>
      <td>${statusBadge(l.status)}</td>
      <td>
        <button class="btn btn-xs btn-outline-primary me-1" onclick="showDetail('${l.id}')">
          <i class="fa fa-eye"></i>
        </button>
        ${l.status === 'Pending' ? `
          <button class="btn btn-xs btn-outline-warning" onclick="editLaporan('${l.id}')">
            <i class="fa fa-edit"></i>
          </button>
        ` : ''}
      </td>
    </tr>
  `).join('');
}

/* ==============================================
   GLOBAL EVENTS (logout, approve, delete, dll)
   ============================================== */
function setupGlobalEvents() {
  document.getElementById('btnLogout').addEventListener('click', logout);

  document.getElementById('btnKonfirmasiHapus').addEventListener('click', async () => {
    if (!App.deleteId) return;
    try {
      await apiHapusLaporan(App.deleteId);
      bootstrap.Modal.getInstance(document.getElementById('modalHapus')).hide();
      showToast('Laporan dihapus.', 'success');
      if (App.currentPage === 'pageLaporanAdmin') loadLaporanAdmin();
      else loadLaporanSaya();
    } catch (err) {
      showToast('Gagal hapus: ' + err.message, 'danger');
    }
    App.deleteId = null;
  });

  document.getElementById('btnSimpanUser').addEventListener('click', handleTambahUser);

  // Export buttons
  document.getElementById('btnExportExcel')?.addEventListener('click', exportExcel);
  document.getElementById('btnExportPDF')?.addEventListener('click', exportPDF);
  document.getElementById('btnPrint')?.addEventListener('click', () => window.print());
}

/* ==============================================
   DETAIL / EDIT LAPORAN
   ============================================== */
async function showDetail(id) {
  const l = DEMO_DATA.laporan.find(d => d.id === id) ||
            App.allLaporan.find(d => d.id === id);
  if (!l) return;

  const isAdmin = App.session.role === 'admin';
  const isPending = l.status === 'Pending';

  document.getElementById('modalDetailBody').innerHTML = `
    <div class="row g-3">
      <div class="col-md-6"><strong>Tanggal:</strong> ${formatDate(l.tanggal)}</div>
      <div class="col-md-6"><strong>Shift:</strong> ${l.shift}</div>
      <div class="col-md-6"><strong>Operator:</strong> ${l.operator}</div>
      <div class="col-md-6"><strong>Mesin:</strong> ${l.mesin}</div>
      <div class="col-md-6"><strong>Produk:</strong> ${l.produk}</div>
      <div class="col-md-6"><strong>Status:</strong> ${statusBadge(l.status)}</div>
    </div>
    <hr />
    <div class="row g-3">
      <div class="col-md-4"><strong>Target:</strong> ${l.target} kg</div>
      <div class="col-md-4"><strong>Tonase:</strong> ${l.tonase} kg</div>
      <div class="col-md-4"><strong>Efisiensi:</strong> ${l.efisiensi}%</div>
      <div class="col-md-4"><strong>Roll:</strong> ${l.roll}</div>
      <div class="col-md-4"><strong>Pack:</strong> ${l.pack}</div>
      <div class="col-md-4"><strong>Downtime:</strong> ${l.downtime} mnt</div>
    </div>
    <hr />
    <div class="row g-3">
      <div class="col-md-6">
        <strong>Reject PM:</strong> ${l.totalRejectPM} kg
        <div class="small text-muted mt-1">
          Kertas Murni: ${l.kertasMurni} | Laminasi: ${l.kertasLaminasi} | Bruck: ${l.bruck} | Curah PE: ${l.curahPE} | Sampah: ${l.sampahPM}
        </div>
      </div>
      <div class="col-md-6">
        <strong>Reject CC:</strong> ${l.totalRejectCC} kg
        <div class="small text-muted mt-1">
          Bukaan Roll: ${l.bukaanRoll} | Sampah: ${l.sampahCC} | BS Turunan: ${l.bsTurunan} | Lipatan: ${l.lipatan}
        </div>
      </div>
      <div class="col-md-6"><strong>Total Reject:</strong> ${l.totalReject} kg (${l.persenReject}%)</div>
      <div class="col-md-6"><strong>Keterangan:</strong> ${l.keteranganDowntime || '—'}</div>
    </div>
  `;

  const footer = document.getElementById('modalDetailFooter');
  footer.innerHTML = `<button type="button" class="btn btn-secondary" data-bs-dismiss="modal">Tutup</button>`;
  if (isAdmin && isPending) {
    footer.innerHTML += `
      <button class="btn btn-success" onclick="doApproval('${l.id}','Approved')">
        <i class="fa fa-check me-1"></i>Approve
      </button>
      <button class="btn btn-danger" onclick="doApproval('${l.id}','Rejected')">
        <i class="fa fa-times me-1"></i>Tolak
      </button>
    `;
  }

  new bootstrap.Modal(document.getElementById('modalDetailLaporan')).show();
}

function editLaporan(id) {
  const l = DEMO_DATA.laporan.find(d => d.id === id) ||
            App.allLaporan.find(d => d.id === id);
  if (!l) return;

  // Isi form dengan data yang ada
  document.getElementById('fTanggal').value   = l.tanggal;
  document.getElementById('fShift').value     = l.shift;
  document.getElementById('fOperator').value  = l.operator;
  document.getElementById('fMesin').value     = l.mesin;
  document.getElementById('fProduk').value    = l.produk;
  document.getElementById('fTarget').value    = l.target;
  document.getElementById('fRoll').value      = l.roll;
  document.getElementById('fPack').value      = l.pack;
  document.getElementById('fTonase').value    = l.tonase;
  document.getElementById('fKertasMurni').value    = l.kertasMurni;
  document.getElementById('fKertasLaminasi').value = l.kertasLaminasi;
  document.getElementById('fBruck').value     = l.bruck;
  document.getElementById('fCurahPE').value   = l.curahPE;
  document.getElementById('fSampahPM').value  = l.sampahPM;
  document.getElementById('fBukaanRoll').value= l.bukaanRoll;
  document.getElementById('fSampahCC').value  = l.sampahCC;
  document.getElementById('fBSTurunan').value = l.bsTurunan;
  document.getElementById('fLipatan').value   = l.lipatan;
  document.getElementById('fDowntime').value  = l.downtime;
  document.getElementById('fKeteranganDowntime').value = l.keteranganDowntime;

  calcRejectPM(); calcRejectCC(); calcSummary();
  App.editingId = id;
  document.getElementById('btnSubmit').innerHTML = '<i class="fa fa-save me-2"></i>Update Laporan';
  navigateTo('pageInput');
  bootstrap.Modal.getOrCreateInstance(document.getElementById('modalDetailLaporan')).hide();
  showToast('Form diisi data laporan. Edit dan submit untuk menyimpan perubahan.', 'info');
}

async function doApproval(id, status) {
  try {
    await apiApproval(id, status);
    bootstrap.Modal.getInstance(document.getElementById('modalDetailLaporan')).hide();
    showToast(`Laporan ${status === 'Approved' ? 'disetujui' : 'ditolak'}.`, 'success');
    if (App.currentPage === 'pageLaporanAdmin') loadLaporanAdmin();
    if (App.currentPage === 'pageDashboard') loadDashboard();
  } catch (err) {
    showToast('Gagal: ' + err.message, 'danger');
  }
}

function hapusLaporan(id) {
  App.deleteId = id;
  new bootstrap.Modal(document.getElementById('modalHapus')).show();
}

/* ==============================================
   KELOLA USER (Admin)
   ============================================== */
async function loadKelolUser() {
  const tbody = document.getElementById('tableUsersBody');
  if (CONFIG.USE_DEMO) {
    tbody.innerHTML = DEMO_DATA.users.map(u => `
      <tr>
        <td>${u.username}</td>
        <td>${u.fullname}</td>
        <td><span class="badge ${u.role==='admin'?'bg-primary':'bg-secondary'}">${u.role==='admin'?'Admin':'Operator'}</span></td>
        <td><span class="badge ${u.status==='active'?'bg-success':'bg-danger'}">${u.status}</span></td>
        <td>${u.lastLogin}</td>
        <td>
          <button class="btn btn-xs btn-outline-danger" onclick="hapusUser('${u.id}')">
            <i class="fa fa-trash"></i>
          </button>
        </td>
      </tr>
    `).join('');
  }
}

async function handleTambahUser() {
  const username = document.getElementById('newUsername').value.trim();
  const fullname = document.getElementById('newFullname').value.trim();
  const password = document.getElementById('newPassword').value;
  const role     = document.getElementById('newRole').value;
  if (!username || !fullname || !password) {
    showToast('Semua field wajib diisi.', 'warning');
    return;
  }
  if (CONFIG.USE_DEMO) {
    const newId = 'U' + String(DEMO_DATA.users.length+1).padStart(3,'0');
    DEMO_DATA.users.push({ id: newId, username, fullname, password, role, status:'active', lastLogin:'-' });
    bootstrap.Modal.getInstance(document.getElementById('modalTambahUser')).hide();
    document.getElementById('formTambahUser').reset();
    showToast('User berhasil ditambahkan.', 'success');
    loadKelolUser();
    return;
  }
  try {
    await gasPost({ action:'tambahUser', data:{ username, fullname, password, role } });
    bootstrap.Modal.getInstance(document.getElementById('modalTambahUser')).hide();
    showToast('User berhasil ditambahkan.', 'success');
    loadKelolUser();
  } catch (err) {
    showToast('Gagal: ' + err.message, 'danger');
  }
}

function hapusUser(id) {
  if (!confirm('Hapus user ini?')) return;
  if (CONFIG.USE_DEMO) {
    DEMO_DATA.users = DEMO_DATA.users.filter(u => u.id !== id);
    loadKelolUser();
    showToast('User dihapus.', 'success');
  }
}

/* ==============================================
   EXPORT (Excel & PDF)
   ============================================== */
function exportExcel() {
  const list = App.allLaporan.length ? App.allLaporan : DEMO_DATA.laporan;
  const rows = list.map(l => ({
    'Tanggal': l.tanggal, 'Shift': l.shift, 'Operator': l.operator,
    'Mesin': l.mesin, 'Produk': l.produk, 'Target (kg)': l.target,
    'Roll': l.roll, 'Pack': l.pack, 'Tonase (kg)': l.tonase,
    'Kertas Murni': l.kertasMurni, 'Laminasi': l.kertasLaminasi,
    'Bruck': l.bruck, 'Curah PE': l.curahPE, 'Sampah PM': l.sampahPM,
    'Total Reject PM': l.totalRejectPM, 'Bukaan Roll': l.bukaanRoll,
    'Sampah CC': l.sampahCC, 'BS Turunan': l.bsTurunan, 'Lipatan': l.lipatan,
    'Total Reject CC': l.totalRejectCC, 'Downtime (mnt)': l.downtime,
    'Ket. Downtime': l.keteranganDowntime, 'Total Reject': l.totalReject,
    '% Reject': l.persenReject, 'Efisiensi %': l.efisiensi, 'Status': l.status,
  }));
  const ws = XLSX.utils.json_to_sheet(rows);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'Laporan Produksi');
  XLSX.writeFile(wb, `LaporanProduksi_${todayISO()}.xlsx`);
  showToast('File Excel berhasil diunduh.', 'success');
}

function exportPDF() {
  const { jsPDF } = window.jspdf;
  const doc = new jsPDF({ orientation:'landscape' });
  doc.setFont('helvetica','bold');
  doc.setFontSize(14);
  doc.text('Laporan Produksi — ProduSys', 14, 16);
  doc.setFontSize(9);
  doc.setFont('helvetica','normal');
  doc.text(`Dicetak: ${new Date().toLocaleString('id-ID')}`, 14, 22);

  const list = App.allLaporan.length ? App.allLaporan : DEMO_DATA.laporan;
  doc.autoTable({
    startY: 28,
    head: [['Tanggal','Shift','Operator','Mesin','Produk','Target','Tonase','Reject','Eff%','Status']],
    body: list.map(l => [
      l.tanggal, l.shift, l.operator, l.mesin, l.produk,
      l.target, l.tonase, l.totalReject, l.efisiensi+'%', l.status
    ]),
    styles: { fontSize: 8 },
    headStyles: { fillColor: [26,58,92] },
  });
  doc.save(`LaporanProduksi_${todayISO()}.pdf`);
  showToast('File PDF berhasil diunduh.', 'success');
}

/* ==============================================
   TOAST NOTIFICATION
   ============================================== */
function showToast(msg, type='info') {
  const icons = { success:'fa-check-circle', danger:'fa-exclamation-circle', info:'fa-info-circle', warning:'fa-exclamation-triangle' };
  const id = 'toast_' + Date.now();
  const html = `
    <div id="${id}" class="toast toast-${type}" role="alert" aria-live="assertive" aria-atomic="true">
      <div class="toast-header">
        <i class="fa ${icons[type]||icons.info} me-2"></i>
        <strong class="me-auto">ProduSys</strong>
        <button type="button" class="btn-close btn-close-white" data-bs-dismiss="toast"></button>
      </div>
      <div class="toast-body">${msg}</div>
    </div>`;
  document.getElementById('toastContainer').insertAdjacentHTML('beforeend', html);
  const toastEl = document.getElementById(id);
  const toast = new bootstrap.Toast(toastEl, { delay:3500 });
  toast.show();
  toastEl.addEventListener('hidden.bs.toast', () => toastEl.remove());
}

/* ==============================================
   HELPER FUNCTIONS
   ============================================== */
function delay(ms) { return new Promise(r => setTimeout(r, ms)); }
function todayISO() { return new Date().toISOString().split('T')[0]; }
function formatDate(iso) {
  if (!iso) return '—';
  const [y,m,d] = iso.split('-');
  return `${d}/${m}/${y}`;
}
function statusBadge(status) {
  const map = {
    'Pending':  `<span class="badge badge-pending">Pending</span>`,
    'Approved': `<span class="badge badge-approved">Approved</span>`,
    'Rejected': `<span class="badge badge-rejected">Ditolak</span>`,
  };
  return map[status] || `<span class="badge bg-secondary">${status}</span>`;
}
function updateChartTheme() {
  // Chart.js mengikuti warna baru saat theme berubah
  Object.values(App.charts).forEach(c => { if (c) c.update(); });
}
