/* =====================================================
   ProduSys — admin.js
   Dashboard, Chart.js, Laporan Admin, DataTables
   ===================================================== */

/* ==============================================
   DASHBOARD — Load & Render
   ============================================== */
async function loadDashboard() {
  document.getElementById('dashboardLastUpdate').textContent =
    'Update: ' + new Date().toLocaleTimeString('id-ID');

  try {
    const list = await apiGetLaporan();
    App.allLaporan = list;
    renderDashboardStats(list);
    renderCharts(list);
    renderPendingTable(list.filter(l => l.status === 'Pending'));
  } catch (err) {
    showToast('Gagal muat dashboard: ' + err.message, 'danger');
  }
}

document.getElementById('btnRefreshDashboard')?.addEventListener('click', loadDashboard);
document.getElementById('chartPeriod')?.addEventListener('change', loadDashboard);

/* --- Statistik ringkasan hari ini --- */
function renderDashboardStats(list) {
  const today = todayISO();
  const todayList = list.filter(l => l.tanggal === today);

  const totalTonase  = todayList.reduce((s,l) => s + (l.tonase||0), 0);
  const totalReject  = todayList.reduce((s,l) => s + (l.totalReject||0), 0);
  const avgEfisiensi = todayList.length
    ? todayList.reduce((s,l) => s + (l.efisiensi||0), 0) / todayList.length
    : 0;
  const totalDowntime = todayList.reduce((s,l) => s + (l.downtime||0), 0);

  document.getElementById('statTotalProduksi').textContent = fmt(totalTonase);
  document.getElementById('statTotalReject').textContent   = fmt(totalReject);
  document.getElementById('statEfisiensi').textContent     = avgEfisiensi.toFixed(1) + '%';
  document.getElementById('statDowntime').textContent      = totalDowntime;

  const sub = `${todayList.length} laporan`;
  document.getElementById('statProduksiSub').textContent  = sub;
  document.getElementById('statRejectSub').textContent    = sub;
  document.getElementById('statEfisiensiSub').textContent = sub;
  document.getElementById('statDowntimeSub').textContent  = sub;
}

function fmt(n) {
  return Number(n).toLocaleString('id-ID', {maximumFractionDigits:1});
}

/* ==============================================
   PENDING TABLE
   ============================================== */
function renderPendingTable(pending) {
  document.getElementById('pendingCount').textContent = pending.length;
  const tbody = document.getElementById('pendingBody');
  if (!pending.length) {
    tbody.innerHTML = '<tr><td colspan="6" class="text-center text-muted py-3">Tidak ada laporan yang menunggu approval.</td></tr>';
    return;
  }
  tbody.innerHTML = pending.map(l => `
    <tr>
      <td>${formatDate(l.tanggal)}</td>
      <td>${l.operator}</td>
      <td>${l.mesin}</td>
      <td>${l.produk}</td>
      <td>${l.tonase} kg</td>
      <td>
        <button class="btn btn-xs btn-success me-1" onclick="doApproval('${l.id}','Approved')">
          <i class="fa fa-check"></i> Approve
        </button>
        <button class="btn btn-xs btn-danger me-1" onclick="doApproval('${l.id}','Rejected')">
          <i class="fa fa-times"></i> Tolak
        </button>
        <button class="btn btn-xs btn-outline-primary" onclick="showDetail('${l.id}')">
          <i class="fa fa-eye"></i>
        </button>
      </td>
    </tr>
  `).join('');
}

/* ==============================================
   LAPORAN ADMIN — Table & Filter
   ============================================== */
let adminDataTable = null;

async function loadLaporanAdmin() {
  const tbody = document.getElementById('tableLaporanAdminBody');
  tbody.innerHTML = '<tr><td colspan="12" class="text-center py-3"><i class="fa fa-spinner fa-spin me-2"></i>Memuat...</td></tr>';

  const filter = {
    tanggalDari:   document.getElementById('filterAdminTanggalDari').value,
    tanggalSampai: document.getElementById('filterAdminTanggalSampai').value,
    shift:         document.getElementById('filterAdminShift').value,
    mesin:         document.getElementById('filterAdminMesin').value,
    status:        document.getElementById('filterAdminStatus').value,
  };

  try {
    const list = await apiGetLaporan(filter);
    App.allLaporan = list;
    renderTableAdmin(list);
  } catch (err) {
    tbody.innerHTML = `<tr><td colspan="12" class="text-center text-danger py-3">${err.message}</td></tr>`;
  }
}

function renderTableAdmin(list) {
  // Hancurkan DataTable sebelumnya
  if (adminDataTable) { adminDataTable.destroy(); adminDataTable = null; }

  const tbody = document.getElementById('tableLaporanAdminBody');
  if (!list.length) {
    tbody.innerHTML = '<tr><td colspan="12" class="text-center text-muted py-4">Tidak ada data ditemukan.</td></tr>';
    return;
  }

  tbody.innerHTML = list.map(l => `
    <tr>
      <td style="white-space:nowrap">${formatDate(l.tanggal)}</td>
      <td><span class="badge bg-secondary">${l.shift}</span></td>
      <td>${l.operator}</td>
      <td>${l.mesin}</td>
      <td>${l.produk}</td>
      <td class="text-end">${l.target}</td>
      <td class="text-end fw-semibold">${l.tonase}</td>
      <td class="text-end text-danger">${l.totalReject}</td>
      <td class="text-end">${l.persenReject}%</td>
      <td class="text-end text-success">${l.efisiensi}%</td>
      <td>${statusBadge(l.status)}</td>
      <td style="white-space:nowrap">
        <button class="btn btn-xs btn-outline-primary me-1" onclick="showDetail('${l.id}')" title="Detail">
          <i class="fa fa-eye"></i>
        </button>
        <button class="btn btn-xs btn-outline-warning me-1" onclick="editLaporan('${l.id}')" title="Edit">
          <i class="fa fa-edit"></i>
        </button>
        <button class="btn btn-xs btn-outline-danger" onclick="hapusLaporan('${l.id}')" title="Hapus">
          <i class="fa fa-trash"></i>
        </button>
      </td>
    </tr>
  `).join('');

  // Aktifkan DataTables
  try {
    adminDataTable = $('#tableLaporanAdmin').DataTable({
      language: {
        url: 'https://cdn.datatables.net/plug-ins/1.13.7/i18n/id.json',
        search: 'Cari:',
        lengthMenu: 'Tampilkan _MENU_ data',
        info: 'Menampilkan _START_ - _END_ dari _TOTAL_ data',
        paginate: { first:'‹‹', last:'››', previous:'‹', next:'›' },
      },
      pageLength: 15,
      order: [[0,'desc']],
      columnDefs: [{ orderable: false, targets: 11 }],
    });
  } catch {}
}

/* ==============================================
   CHARTS — Chart.js
   ============================================== */
const CHART_COLORS = {
  blue:   '#4361ee', green: '#00c07a', red: '#e63946',
  orange: '#f4a261', purple:'#7b5ea7', teal:'#2ec4b6',
  bg: () => getComputedStyle(document.documentElement).getPropertyValue('--bg-card').trim(),
  text: () => getComputedStyle(document.documentElement).getPropertyValue('--text').trim(),
  muted: () => getComputedStyle(document.documentElement).getPropertyValue('--text-muted').trim(),
  border: () => getComputedStyle(document.documentElement).getPropertyValue('--border').trim(),
};

// Defaults Chart.js global
Chart.defaults.font.family = "'Inter', 'Segoe UI', sans-serif";
Chart.defaults.font.size   = 12;

function getChartDefaults() {
  return {
    plugins: {
      legend: { labels: { color: CHART_COLORS.text(), boxWidth:12 } },
    },
    scales: {
      x: {
        ticks: { color: CHART_COLORS.muted() },
        grid:  { color: CHART_COLORS.border() },
      },
      y: {
        ticks: { color: CHART_COLORS.muted() },
        grid:  { color: CHART_COLORS.border() },
      }
    }
  };
}

function destroyChart(key) {
  if (App.charts[key]) { App.charts[key].destroy(); App.charts[key] = null; }
}

function renderCharts(list) {
  const days = parseInt(document.getElementById('chartPeriod')?.value || 7);
  const cutoff = new Date();
  cutoff.setDate(cutoff.getDate() - days);
  const filtered = list.filter(l => new Date(l.tanggal) >= cutoff);

  chartProduksiShift(filtered, days);
  chartRejectDistribusi(filtered);
  chartMesin(filtered);
  chartDowntime(filtered);
}

/* --- Grafik produksi per shift per hari --- */
function chartProduksiShift(list, days) {
  destroyChart('shift');

  // Buat label hari-hari terakhir
  const labels = [];
  for (let i = days-1; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    labels.push(d.toISOString().split('T')[0]);
  }

  const shifts = ['Shift 1','Shift 2','Shift 3'];
  const colors = [CHART_COLORS.blue, CHART_COLORS.green, CHART_COLORS.orange];

  const datasets = shifts.map((shift, idx) => ({
    label: shift,
    data: labels.map(day =>
      list.filter(l => l.tanggal === day && l.shift === shift)
          .reduce((s,l) => s+(l.tonase||0), 0)
    ),
    backgroundColor: colors[idx] + '88',
    borderColor: colors[idx],
    borderWidth: 2,
    borderRadius: 4,
  }));

  const ctx = document.getElementById('chartProduksiShift').getContext('2d');
  App.charts.shift = new Chart(ctx, {
    type: 'bar',
    data: { labels: labels.map(d => formatDate(d)), datasets },
    options: {
      ...getChartDefaults(),
      responsive: true,
      plugins: {
        legend: { labels: { color: CHART_COLORS.text() } },
      },
      scales: {
        x: { stacked:false, ticks: { color: CHART_COLORS.muted() }, grid: { color: CHART_COLORS.border() } },
        y: { beginAtZero:true, ticks: { color: CHART_COLORS.muted() }, grid: { color: CHART_COLORS.border() } },
      }
    }
  });
}

/* --- Pie distribusi reject --- */
function chartRejectDistribusi(list) {
  destroyChart('reject');

  const totals = {
    'Kertas Murni':    list.reduce((s,l) => s+(l.kertasMurni||0),0),
    'Laminasi':        list.reduce((s,l) => s+(l.kertasLaminasi||0),0),
    'Bruck':           list.reduce((s,l) => s+(l.bruck||0),0),
    'Curah PE':        list.reduce((s,l) => s+(l.curahPE||0),0),
    'Sampah PM':       list.reduce((s,l) => s+(l.sampahPM||0),0),
    'Bukaan Roll':     list.reduce((s,l) => s+(l.bukaanRoll||0),0),
    'Sampah CC':       list.reduce((s,l) => s+(l.sampahCC||0),0),
    'BS Turunan':      list.reduce((s,l) => s+(l.bsTurunan||0),0),
    'Lipatan':         list.reduce((s,l) => s+(l.lipatan||0),0),
  };

  const clrs = [
    '#4361ee','#00c07a','#e63946','#f4a261',
    '#7b5ea7','#2ec4b6','#f72585','#3a86ff','#8338ec'
  ];

  const ctx = document.getElementById('chartRejectDistribusi').getContext('2d');
  App.charts.reject = new Chart(ctx, {
    type: 'doughnut',
    data: {
      labels: Object.keys(totals),
      datasets: [{ data: Object.values(totals), backgroundColor: clrs, borderWidth:2 }],
    },
    options: {
      responsive: true,
      plugins: {
        legend: {
          position: 'bottom',
          labels: { color: CHART_COLORS.text(), padding:8, boxWidth:10, font:{size:11} }
        }
      }
    }
  });
}

/* --- Mesin paling produktif (horizontal bar) --- */
function chartMesin(list) {
  destroyChart('mesin');

  const mesinMap = {};
  list.forEach(l => {
    mesinMap[l.mesin] = (mesinMap[l.mesin]||0) + (l.tonase||0);
  });
  const sorted = Object.entries(mesinMap).sort((a,b) => b[1]-a[1]);

  const ctx = document.getElementById('chartMesin').getContext('2d');
  App.charts.mesin = new Chart(ctx, {
    type: 'bar',
    data: {
      labels: sorted.map(e=>e[0]),
      datasets: [{
        label: 'Tonase (kg)',
        data: sorted.map(e=>e[1]),
        backgroundColor: CHART_COLORS.blue+'99',
        borderColor: CHART_COLORS.blue,
        borderWidth:2,
        borderRadius:6,
      }]
    },
    options: {
      ...getChartDefaults(),
      indexAxis: 'y',
      plugins: { legend: { display:false } },
      scales: {
        x: { beginAtZero:true, ticks:{color:CHART_COLORS.muted()}, grid:{color:CHART_COLORS.border()} },
        y: { ticks:{color:CHART_COLORS.muted()}, grid:{display:false} },
      }
    }
  });
}

/* --- Downtime per mesin --- */
function chartDowntime(list) {
  destroyChart('downtime');

  const dtMap = {};
  list.forEach(l => {
    dtMap[l.mesin] = (dtMap[l.mesin]||0) + (l.downtime||0);
  });
  const sorted = Object.entries(dtMap).sort((a,b) => b[1]-a[1]);

  const ctx = document.getElementById('chartDowntime').getContext('2d');
  App.charts.downtime = new Chart(ctx, {
    type: 'bar',
    data: {
      labels: sorted.map(e=>e[0]),
      datasets: [{
        label: 'Downtime (mnt)',
        data: sorted.map(e=>e[1]),
        backgroundColor: CHART_COLORS.red+'99',
        borderColor: CHART_COLORS.red,
        borderWidth:2,
        borderRadius:6,
      }]
    },
    options: {
      ...getChartDefaults(),
      plugins: { legend:{ display:false } },
      scales: {
        x: { ticks:{color:CHART_COLORS.muted()}, grid:{color:CHART_COLORS.border()} },
        y: { beginAtZero:true, ticks:{color:CHART_COLORS.muted()}, grid:{color:CHART_COLORS.border()} },
      }
    }
  });
}
