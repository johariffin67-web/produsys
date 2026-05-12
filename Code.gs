// =====================================================
// ProduSys — Code.gs
// Google Apps Script Backend
// =====================================================
// CARA DEPLOY:
// 1. Buka script.google.com → New Project → Paste kode ini
// 2. Klik ikon roda gigi (Project Settings) → catat Script ID
// 3. Extensions > Apps Script > Deploy > New Deployment
//    - Type: Web App
//    - Execute as: Me
//    - Who has access: Anyone (untuk akses publik)
// 4. Copy URL web app → tempel ke CONFIG.GAS_URL di js/app.js
// =====================================================

// =============================================
// KONFIGURASI — Ganti SPREADSHEET_ID
// =============================================
const SS_ID = 'GANTI_DENGAN_SPREADSHEET_ID_ANDA';
// Contoh: '1BxiMVs0XRA5nFMdKvBdBZjgmUUqptlbs74OgVE2upms'

const SHEET_PRODUKSI = 'PRODUKSI';
const SHEET_USERS    = 'USERS';
const SHEET_LOG      = 'LOG';

// =============================================
// doGet — Handle permintaan GET
// =============================================
function doGet(e) {
  const params = e.parameter;
  const action  = params.action || '';

  try {
    let result;

    switch (action) {
      case 'getLaporan':
        result = getLaporan(params);
        break;
      case 'getDashboard':
        result = getDashboard(params);
        break;
      case 'ping':
        result = { status: 'ok', time: new Date().toISOString() };
        break;
      default:
        result = { error: 'Action tidak dikenal: ' + action };
    }

    return jsonResponse({ success: true, data: result });
  } catch (err) {
    return jsonResponse({ success: false, message: err.message });
  }
}

// =============================================
// doPost — Handle permintaan POST
// =============================================
function doPost(e) {
  let payload;
  try {
    payload = JSON.parse(e.postData.contents);
  } catch {
    return jsonResponse({ success: false, message: 'Payload tidak valid.' });
  }

  const action = payload.action || '';

  try {
    let result;

    switch (action) {
      case 'login':
        result = login(payload.username, payload.password);
        break;
      case 'tambahLaporan':
        result = tambahLaporan(payload.data);
        break;
      case 'editLaporan':
        result = editLaporan(payload.id, payload.data);
        break;
      case 'hapusLaporan':
        result = hapusLaporan(payload.id);
        break;
      case 'approval':
        result = approval(payload.id, payload.status);
        break;
      case 'tambahUser':
        result = tambahUser(payload.data);
        break;
      case 'hapusUser':
        result = hapusUser(payload.id);
        break;
      default:
        return jsonResponse({ success: false, message: 'Action tidak dikenal: ' + action });
    }

    return jsonResponse({ success: true, data: result });
  } catch (err) {
    Logger.log('Error: ' + err.message);
    return jsonResponse({ success: false, message: err.message });
  }
}

// =============================================
// AUTH — Login
// =============================================
function login(username, password) {
  const sheet = getSheet(SHEET_USERS);
  const rows  = sheet.getDataRange().getValues();
  const header = rows[0];

  // Cari kolom
  const iUser = header.indexOf('Username');
  const iPass = header.indexOf('Password');
  const iRole = header.indexOf('Role');
  const iName = header.indexOf('NamaLengkap');
  const iId   = header.indexOf('ID');
  const iStat = header.indexOf('Status');
  const iLast = header.indexOf('LastLogin');

  for (let i = 1; i < rows.length; i++) {
    const row = rows[i];
    if (
      row[iUser].toString().toLowerCase() === username.toLowerCase() &&
      row[iPass].toString() === password &&
      row[iStat].toString() === 'active'
    ) {
      // Update last login
      sheet.getRange(i+1, iLast+1).setValue(new Date().toLocaleDateString('id-ID'));

      return {
        id:       row[iId].toString(),
        username: row[iUser].toString(),
        fullname: row[iName].toString(),
        role:     row[iRole].toString(),
        status:   row[iStat].toString(),
      };
    }
  }

  throw new Error('Username atau password salah, atau akun tidak aktif.');
}

// =============================================
// LAPORAN — CRUD
// =============================================

// Ambil semua laporan (dengan filter opsional)
function getLaporan(params) {
  const sheet = getSheet(SHEET_PRODUKSI);
  const rows  = sheet.getDataRange().getValues();
  if (rows.length <= 1) return [];

  const header = rows[0];
  const result = [];

  for (let i = 1; i < rows.length; i++) {
    const row = rows[i];
    if (!row[0]) continue; // skip baris kosong

    const obj = {};
    header.forEach((h, idx) => {
      obj[toCamel(h)] = row[idx];
    });

    // Terapkan filter
    if (params.userId    && obj.userId    !== params.userId)    continue;
    if (params.shift     && obj.shift     !== params.shift)     continue;
    if (params.mesin     && obj.mesin     !== params.mesin)     continue;
    if (params.status    && obj.status    !== params.status)    continue;
    if (params.tanggalDari   && obj.tanggal < params.tanggalDari)   continue;
    if (params.tanggalSampai && obj.tanggal > params.tanggalSampai) continue;

    result.push(obj);
  }

  // Urutkan terbaru dulu
  return result.reverse();
}

// Tambah laporan baru
function tambahLaporan(data) {
  const sheet  = getSheet(SHEET_PRODUKSI);
  const header = sheet.getRange(1,1,1,sheet.getLastColumn()).getValues()[0];
  const id     = generateId('L');
  const timestamp = new Date().toLocaleString('id-ID');

  const rowData = header.map(h => {
    const key = toCamel(h);
    if (h === 'ID')        return id;
    if (h === 'Timestamp') return timestamp;
    return data[key] !== undefined ? data[key] : '';
  });

  sheet.appendRow(rowData);
  writeLog('TAMBAH', id, data.userId || '');
  return { id };
}

// Edit laporan
function editLaporan(id, data) {
  const sheet = getSheet(SHEET_PRODUKSI);
  const rows  = sheet.getDataRange().getValues();
  const header = rows[0];
  const iId   = header.indexOf('ID');

  for (let i = 1; i < rows.length; i++) {
    if (rows[i][iId] === id) {
      header.forEach((h, idx) => {
        const key = toCamel(h);
        if (key !== 'id' && key !== 'timestamp' && data[key] !== undefined) {
          sheet.getRange(i+1, idx+1).setValue(data[key]);
        }
      });
      writeLog('EDIT', id, data.userId || '');
      return { id };
    }
  }
  throw new Error('Laporan tidak ditemukan: ' + id);
}

// Hapus laporan
function hapusLaporan(id) {
  const sheet = getSheet(SHEET_PRODUKSI);
  const rows  = sheet.getDataRange().getValues();
  const iId   = rows[0].indexOf('ID');

  for (let i = rows.length - 1; i >= 1; i--) {
    if (rows[i][iId] === id) {
      sheet.deleteRow(i + 1);
      writeLog('HAPUS', id, '');
      return { id };
    }
  }
  throw new Error('Laporan tidak ditemukan: ' + id);
}

// Approval laporan
function approval(id, status) {
  const sheet = getSheet(SHEET_PRODUKSI);
  const rows  = sheet.getDataRange().getValues();
  const header = rows[0];
  const iId     = header.indexOf('ID');
  const iStatus = header.indexOf('StatusApproval');

  for (let i = 1; i < rows.length; i++) {
    if (rows[i][iId] === id) {
      sheet.getRange(i+1, iStatus+1).setValue(status);
      writeLog('APPROVAL:'+status, id, '');
      return { id, status };
    }
  }
  throw new Error('Laporan tidak ditemukan.');
}

// =============================================
// USER — Tambah & Hapus
// =============================================
function tambahUser(data) {
  // Cek duplikasi username
  const sheet = getSheet(SHEET_USERS);
  const rows  = sheet.getDataRange().getValues();
  const iUser = rows[0].indexOf('Username');
  for (let i = 1; i < rows.length; i++) {
    if (rows[i][iUser].toString().toLowerCase() === data.username.toLowerCase()) {
      throw new Error('Username sudah terdaftar.');
    }
  }

  const id = generateId('U');
  sheet.appendRow([id, data.username, data.password, data.fullname, data.role, 'active', '-']);
  return { id };
}

function hapusUser(id) {
  const sheet = getSheet(SHEET_USERS);
  const rows  = sheet.getDataRange().getValues();
  const iId   = rows[0].indexOf('ID');
  for (let i = rows.length - 1; i >= 1; i--) {
    if (rows[i][iId] === id) {
      sheet.deleteRow(i + 1);
      return { id };
    }
  }
  throw new Error('User tidak ditemukan.');
}

// =============================================
// DASHBOARD STATS
// =============================================
function getDashboard(params) {
  const list = getLaporan(params);
  const today = new Date().toISOString().split('T')[0];
  const todayList = list.filter(l => l.tanggal === today);

  const totalTonase  = todayList.reduce((s,l) => s + Number(l.tonase||0),  0);
  const totalReject  = todayList.reduce((s,l) => s + Number(l.totalReject||0), 0);
  const avgEfisiensi = todayList.length
    ? todayList.reduce((s,l) => s + Number(l.efisiensi||0), 0) / todayList.length
    : 0;
  const totalDowntime = todayList.reduce((s,l) => s + Number(l.downtime||0), 0);
  const pending = list.filter(l => l.status === 'Pending').length;

  return { totalTonase, totalReject, avgEfisiensi, totalDowntime, pending, list };
}

// =============================================
// SETUP SHEET (jalankan sekali saat pertama kali)
// =============================================
function setupSheets() {
  const ss = SpreadsheetApp.openById(SS_ID);

  // ---- Sheet PRODUKSI ----
  let sheet = ss.getSheetByName(SHEET_PRODUKSI);
  if (!sheet) sheet = ss.insertSheet(SHEET_PRODUKSI);
  const headerProduksi = [
    'ID','Timestamp','Tanggal','Shift','NamaOperator','Mesin','Produk',
    'Target','Roll','Pack','Tonase',
    'KertasMurni','KertasLaminasi','Bruck','CurahPE','SampahPM','TotalRejectPM',
    'BukaanRoll','SampahCC','BSTurunan','Lipatan','TotalRejectCC',
    'Downtime','KeteranganDowntime',
    'TotalReject','PersenReject','Efisiensi','StatusApproval','UserID'
  ];
  if (!sheet.getRange(1,1).getValue()) {
    sheet.getRange(1,1,1,headerProduksi.length).setValues([headerProduksi]);
    sheet.setFrozenRows(1);
    formatHeaderRow(sheet, headerProduksi.length);
  }

  // ---- Sheet USERS ----
  let usersSheet = ss.getSheetByName(SHEET_USERS);
  if (!usersSheet) usersSheet = ss.insertSheet(SHEET_USERS);
  const headerUsers = ['ID','Username','Password','NamaLengkap','Role','Status','LastLogin'];
  if (!usersSheet.getRange(1,1).getValue()) {
    usersSheet.getRange(1,1,1,headerUsers.length).setValues([headerUsers]);
    usersSheet.setFrozenRows(1);
    formatHeaderRow(usersSheet, headerUsers.length);

    // Tambah akun admin default
    usersSheet.appendRow(['U001','admin','admin123','Administrator','admin','active','-']);
    usersSheet.appendRow(['U002','operator1','op123','Operator Satu','user','active','-']);
  }

  // ---- Sheet LOG ----
  let logSheet = ss.getSheetByName(SHEET_LOG);
  if (!logSheet) logSheet = ss.insertSheet(SHEET_LOG);
  const headerLog = ['Timestamp','Action','DataID','UserID'];
  if (!logSheet.getRange(1,1).getValue()) {
    logSheet.getRange(1,1,1,headerLog.length).setValues([headerLog]);
    logSheet.setFrozenRows(1);
    formatHeaderRow(logSheet, headerLog.length);
  }

  return 'Setup selesai! Sheet PRODUKSI, USERS, dan LOG telah dibuat.';
}

// =============================================
// HELPER FUNCTIONS
// =============================================

function getSheet(name) {
  const ss = SpreadsheetApp.openById(SS_ID);
  const sheet = ss.getSheetByName(name);
  if (!sheet) throw new Error('Sheet tidak ditemukan: ' + name);
  return sheet;
}

function jsonResponse(obj) {
  return ContentService
    .createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}

function generateId(prefix) {
  return prefix + new Date().getTime().toString(36).toUpperCase();
}

// Konversi nama kolom ke camelCase
// Contoh: 'NamaOperator' → 'namaOperator'
function toCamel(str) {
  if (!str) return '';
  return str.charAt(0).toLowerCase() + str.slice(1);
}

function formatHeaderRow(sheet, cols) {
  const range = sheet.getRange(1, 1, 1, cols);
  range.setBackground('#1a3a5c');
  range.setFontColor('#ffffff');
  range.setFontWeight('bold');
  range.setHorizontalAlignment('center');
}

function writeLog(action, dataId, userId) {
  try {
    const sheet = getSheet(SHEET_LOG);
    sheet.appendRow([new Date().toLocaleString('id-ID'), action, dataId, userId]);
  } catch { /* ignore log errors */ }
}

// =============================================
// TEST FUNGSI — Jalankan dari editor GAS
// =============================================
function testLogin() {
  const result = login('admin', 'admin123');
  Logger.log(JSON.stringify(result));
}

function testTambahLaporan() {
  const data = {
    tanggal:'2025-05-10', shift:'Shift 1', namaOperator:'Test User',
    mesin:'Mesin A', produk:'Kantong PE', target:1000,
    roll:50, pack:200, tonase:980,
    kertasMurni:5, kertasLaminasi:3, bruck:2, curahPE:1, sampahPM:1, totalRejectPM:12,
    bukaanRoll:4, sampahCC:2, bsTurunan:1, lipatan:1, totalRejectCC:8,
    downtime:30, keteranganDowntime:'Test',
    totalReject:20, persenReject:2.04, efisiensi:97.96,
    statusApproval:'Pending', userId:'U001',
  };
  Logger.log(JSON.stringify(tambahLaporan(data)));
}
