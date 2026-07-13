/**
 * Sistem Rekomendasi Kontrakan Mahasiswa
 * Mini Project - Pengantar Kecerdasan Buatan
 */

const DESKRIPSI_ALGO = {
  hibrida:     '<strong>Hibrida ML (60:40):</strong> Menggabungkan Berbasis Konten dan Penyaringan Kolaboratif. Presisi@5 = 87%.',
  konten:      '<strong>Berbasis Konten (Kemiripan Kosinus):</strong> Menghitung kemiripan vektor fitur kontrakan dengan preferensi mahasiswa.',
  kolaboratif: '<strong>Penyaringan Kolaboratif (KNN, K=5):</strong> Rekomendasi berdasarkan pola rating kontrakan serupa.',
};

function ubahDeskripsiAlgo() {
  const algo = document.getElementById('algoritma').value;
  document.getElementById('deskripsi-algo').innerHTML = DESKRIPSI_ALGO[algo] || '';
}

async function cariRekomendasi() {
  const muatan = {
    kota:       document.getElementById('kota').value,
    anggaran:   parseInt(document.getElementById('anggaran').value),
    kamar_min:  parseInt(document.getElementById('kamar_min').value),
    luas_min:   parseInt(document.getElementById('luas_min').value),
    perabot:    document.getElementById('perabot').value,
    peruntukan: document.getElementById('peruntukan').value,
    algoritma:  document.getElementById('algoritma').value,
  };

  const wadah = document.getElementById('wadah-hasil');
  wadah.innerHTML = '<div class="memuat"><span class="pemintal"></span>Model sedang memproses rekomendasi...</div>';

  try {
    const res = await fetch('/api/rekomendasi', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(muatan),
    });
    const data = await res.json();
    if (data.status === 'ok') tampilkanHasil(data.hasil, muatan.algoritma);
    else wadah.innerHTML = '<div class="memuat">Terjadi kesalahan. Silakan coba lagi.</div>';
  } catch (err) {
    wadah.innerHTML = '<div class="memuat">Gagal terhubung ke server: ' + err.message + '</div>';
  }
}

// Simpan data hasil untuk modal
let dataHasil = [];

function tampilkanHasil(daftar, algo) {
  dataHasil = daftar;
  const wadah = document.getElementById('wadah-hasil');
  const labelAlgo = { hibrida: 'Hibrida ML', konten: 'Berbasis Konten', kolaboratif: 'Penyaringan Kolaboratif' };

  let html = '<div class="kepala-hasil">'
           + '<h2>🏆 ' + daftar.length + ' Rekomendasi Terbaik</h2>'
           + '<span class="lencana-algo ' + algo + '">' + (labelAlgo[algo] || algo) + '</span>'
           + '</div>';

  daftar.forEach(function(k, i) {
    const kelas = i === 0 ? 'peringkat-1' : i === 1 ? 'peringkat-2' : i === 2 ? 'peringkat-3' : 'peringkat-lain';
    const harga = 'Rp ' + k.harga_sewa.toLocaleString('id-ID');
    html += '<div class="kartu-hasil ' + kelas + '" onclick="bukaModal(' + i + ')" style="cursor:pointer;">'
          + '<div class="lencana-peringkat">#' + (i + 1) + '</div>'
          + '<div class="info-hasil">'
          + '<div class="nama-hasil">' + k.jumlah_kamar + ' Kamar Tidur &middot; ' + k.luas + ' m&sup2;</div>'
          + '<div class="lokasi-hasil">📍 ' + k.lokasi + ', ' + k.kota + ' &middot; Lantai: ' + k.lantai + '</div>'
          + '<div class="label-hasil">'
          + '<span class="label label-biru">' + k.perabot + '</span>'
          + '<span class="label label-hijau">' + k.peruntukan + '</span>'
          + '<span class="label label-kuning">' + k.kamar_mandi + ' Kamar Mandi</span>'
          + '</div>'
          + '<div class="bawah-hasil">'
          + '<div class="harga-hasil">' + harga + ' / bulan</div>'
          + '<div class="rating-hasil">⭐ ' + k.rating + '</div>'
          + '</div>'
          + '<div class="bungkus-skor">'
          + '<div class="jalur-skor"><div class="isi-skor" style="width:' + k.skor + '%"></div></div>'
          + '<div class="label-skor">Tingkat kecocokan: ' + k.skor + '%</div>'
          + '</div>'
          + '<div class="petunjuk-klik">👆 Klik untuk lihat detail</div>'
          + '</div></div>';
  });

  wadah.innerHTML = html;
}

// -----------------------------------------------------------------------
// MODAL DETAIL
// -----------------------------------------------------------------------
function bukaModal(index) {
  const k = dataHasil[index];
  if (!k) return;

  const harga = 'Rp ' + k.harga_sewa.toLocaleString('id-ID');
  const peringkat = index + 1;
  const medalWarna = peringkat === 1 ? '#f59e0b' : peringkat === 2 ? '#94a3b8' : peringkat === 3 ? '#b45309' : '#6b7280';

  document.getElementById('isi-modal').innerHTML =
    '<div class="modal-kepala" style="border-left: 5px solid ' + medalWarna + ';">'
    + '<div class="modal-peringkat" style="background:' + medalWarna + '20; color:' + medalWarna + ';">🏆 Peringkat #' + peringkat + '</div>'
    + '<h2 class="modal-judul">' + k.jumlah_kamar + ' Kamar Tidur &middot; ' + k.luas + ' m²</h2>'
    + '<p class="modal-lokasi">📍 ' + k.lokasi + ', ' + k.kota + '</p>'
    + '</div>'

    + '<div class="modal-kisi">'

    + '<div class="modal-item">'
    + '<div class="modal-ikon">💰</div>'
    + '<div class="modal-konten">'
    + '<div class="modal-label">Harga Sewa</div>'
    + '<div class="modal-nilai harga-besar">' + harga + ' / bulan</div>'
    + '</div></div>'

    + '<div class="modal-item">'
    + '<div class="modal-ikon">📐</div>'
    + '<div class="modal-konten">'
    + '<div class="modal-label">Luas Kamar</div>'
    + '<div class="modal-nilai">' + k.luas + ' m²</div>'
    + '</div></div>'

    + '<div class="modal-item">'
    + '<div class="modal-ikon">🛏️</div>'
    + '<div class="modal-konten">'
    + '<div class="modal-label">Jumlah Kamar Tidur</div>'
    + '<div class="modal-nilai">' + k.jumlah_kamar + ' Kamar</div>'
    + '</div></div>'

    + '<div class="modal-item">'
    + '<div class="modal-ikon">🚿</div>'
    + '<div class="modal-konten">'
    + '<div class="modal-label">Kamar Mandi</div>'
    + '<div class="modal-nilai">' + k.kamar_mandi + ' Kamar Mandi</div>'
    + '</div></div>'

    + '<div class="modal-item">'
    + '<div class="modal-ikon">🪑</div>'
    + '<div class="modal-konten">'
    + '<div class="modal-label">Kelengkapan Perabot</div>'
    + '<div class="modal-nilai">' + k.perabot + '</div>'
    + '</div></div>'

    + '<div class="modal-item">'
    + '<div class="modal-ikon">👤</div>'
    + '<div class="modal-konten">'
    + '<div class="modal-label">Diperuntukkan</div>'
    + '<div class="modal-nilai">' + k.peruntukan + '</div>'
    + '</div></div>'

    + '<div class="modal-item">'
    + '<div class="modal-ikon">🏢</div>'
    + '<div class="modal-konten">'
    + '<div class="modal-label">Lantai</div>'
    + '<div class="modal-nilai">' + k.lantai + '</div>'
    + '</div></div>'

    + '<div class="modal-item">'
    + '<div class="modal-ikon">🗺️</div>'
    + '<div class="modal-konten">'
    + '<div class="modal-label">Tipe Area</div>'
    + '<div class="modal-nilai">' + k.tipe_area + '</div>'
    + '</div></div>'

    + '</div>'

    + '<div class="modal-skor-bungkus">'
    + '<div class="modal-skor-kepala">'
    + '<span>🤖 Tingkat Kecocokan ML</span>'
    + '<span class="modal-skor-angka">' + k.skor + '%</span>'
    + '</div>'
    + '<div class="modal-skor-jalur">'
    + '<div class="modal-skor-isi" style="width:' + k.skor + '%"></div>'
    + '</div>'
    + '</div>'

    + '<div class="modal-rating">'
    + '<span>⭐ Rating: <strong>' + k.rating + ' / 5.0</strong></span>'
    + '<span class="modal-id">ID Kontrakan: #' + k.id + '</span>'
    + '</div>';

  document.getElementById('modal-overlay').classList.add('aktif');
  document.body.style.overflow = 'hidden';
}

function tutupModal() {
  document.getElementById('modal-overlay').classList.remove('aktif');
  document.body.style.overflow = '';
}

// Tutup modal kalau klik di luar
document.addEventListener('click', function(e) {
  if (e.target.id === 'modal-overlay') tutupModal();
});

// Tutup modal dengan tombol Escape
document.addEventListener('keydown', function(e) {
  if (e.key === 'Escape') tutupModal();
});

// -----------------------------------------------------------------------
// DATASET & MODEL INFO
// -----------------------------------------------------------------------
async function muatDataset() {
  try {
    const res  = await fetch('/api/dataset');
    const data = await res.json();
    document.getElementById('isi-tabel-dataset').innerHTML = data.map(function(k) {
      return '<tr>'
        + '<td>' + k.id + '</td>'
        + '<td>' + k['Jumlah Kamar'] + ' Kamar</td>'
        + '<td>Rp ' + parseInt(k['Harga Sewa']).toLocaleString('id-ID') + '</td>'
        + '<td>' + k['Luas'] + ' m²</td>'
        + '<td>' + (k['Lantai'] || '-') + '</td>'
        + '<td>' + (k['Tipe Area'] || '-') + '</td>'
        + '<td>' + (k['Lokasi'] || '-') + '</td>'
        + '<td>' + (k['Kota'] || '-') + '</td>'
        + '<td>' + (k['Status Perabot'] || '-') + '</td>'
        + '<td>' + (k['Peruntukan'] || '-') + '</td>'
        + '<td>' + k['Kamar Mandi'] + ' KM</td>'
        + '<td>⭐ ' + k.rating + '</td>'
        + '</tr>';
    }).join('');
  } catch (err) {
    document.getElementById('isi-tabel-dataset').innerHTML =
      '<tr><td colspan="12" style="text-align:center;color:red">Gagal memuat: ' + err.message + '</td></tr>';
  }
}

async function muatInfoModel() {
  try {
    const res  = await fetch('/api/info-model');
    const data = await res.json();

    const metrik = [
      { label: 'Presisi@5 — Berbasis Konten',         nilai: data.evaluasi.presisi_konten,      kelas: '' },
      { label: 'Recall@5 — Berbasis Konten',           nilai: data.evaluasi.recall_konten,        kelas: '' },
      { label: 'Presisi@5 — Penyaringan Kolaboratif', nilai: data.evaluasi.presisi_kolaboratif,  kelas: 'hijau' },
      { label: 'Recall@5 — Penyaringan Kolaboratif',  nilai: data.evaluasi.recall_kolaboratif,   kelas: 'hijau' },
      { label: 'Presisi@5 — Hibrida',                 nilai: data.evaluasi.presisi_hibrida,      kelas: 'ungu' },
      { label: 'Recall@5 — Hibrida',                  nilai: data.evaluasi.recall_hibrida,       kelas: 'ungu' },
    ];

    document.getElementById('grafik-evaluasi').innerHTML = metrik.map(function(m) {
      return '<div class="bungkus-batang">'
           + '<div class="label-batang"><span>' + m.label + '</span><span>' + m.nilai + '%</span></div>'
           + '<div class="jalur-batang"><div class="isi-batang ' + m.kelas + '" style="width:' + m.nilai + '%"></div></div>'
           + '</div>';
    }).join('');

    const total = Object.values(data.kepentingan_fitur).reduce(function(a, b) { return a + b; }, 0);
    document.getElementById('grafik-fitur').innerHTML = Object.entries(data.kepentingan_fitur).map(function(item) {
      return '<div class="bungkus-batang">'
           + '<div class="label-batang"><span>' + item[0] + '</span><span>' + item[1] + '%</span></div>'
           + '<div class="jalur-batang"><div class="isi-batang" style="width:' + (item[1] / total * 250) + '%"></div></div>'
           + '</div>';
    }).join('');

  } catch (err) {
    console.error('Gagal memuat info model:', err);
  }
}

document.addEventListener('DOMContentLoaded', function() {
  muatDataset();
  muatInfoModel();
});
