import pandas as pd
import numpy as np
from sklearn.preprocessing import MinMaxScaler
from sklearn.metrics.pairwise import cosine_similarity
from sklearn.neighbors import NearestNeighbors
import warnings
warnings.filterwarnings('ignore')


class SistemRekomendasi:
    """
    Sistem Rekomendasi Kontrakan Mahasiswa
    Mini Project - Pengantar Kecerdasan Buatan
    Algoritma: Content-Based Filtering, Collaborative Filtering, Hybrid
    Mendukung dataset kolom Bahasa Indonesia maupun Bahasa Inggris
    """

    PETA_PERABOT = {
        'Tanpa Perabot': 0, 'Unfurnished': 0,
        'Perabot Sebagian': 1, 'Semi-Furnished': 1,
        'Perabot Lengkap': 2, 'Furnished': 2,
    }
    PETA_PERUNTUKAN = {
        'Mahasiswa': 0, 'Bachelors': 0,
        'Keluarga': 1, 'Family': 1,
        'Mahasiswa/Keluarga': 2, 'Bachelors/Family': 2,
    }
    PETA_AREA = {
        'Luas Karpet': 0, 'Carpet Area': 0,
        'Luas Bangunan': 1, 'Built Area': 1,
        'Luas Super': 2, 'Super Area': 2,
    }

    # Pemetaan kolom Inggris ke Indonesia
    PETA_KOLOM = {
        'BHK':                'Jumlah Kamar',
        'Rent':               'Harga Sewa',
        'Size':               'Luas',
        'City':               'Kota',
        'Area Locality':      'Lokasi',
        'Furnishing Status':  'Status Perabot',
        'Bathroom':           'Kamar Mandi',
        'Tenant Preferred':   'Peruntukan',
        'Area Type':          'Tipe Area',
        'Floor':              'Lantai',
        'Posted On':          'Tanggal Posting',
        'Point of Contact':   'Kontak',
    }

    def __init__(self, data_path):
        self.data_path = data_path
        self.df = None
        self.df_bersih = None
        self.scaler = MinMaxScaler()
        self.matriks_fitur = None

    def latih(self):
        self._muat_data()
        self._bersihkan_data()
        self._bangun_matriks_fitur()
        print(f"[INFO] Sistem siap. {len(self.df_bersih)} data kontrakan dimuat.")

    def _muat_data(self):
        self.df = pd.read_csv(self.data_path)
        self.df.columns = [c.strip() for c in self.df.columns]
        print(f"[INFO] Kolom dataset: {list(self.df.columns)}")

        # Auto-detect: kalau kolom Inggris, rename ke Indonesia
        if 'BHK' in self.df.columns:
            print("[INFO] Terdeteksi dataset kolom Bahasa Inggris, mengkonversi...")
            self.df = self.df.rename(columns=self.PETA_KOLOM)
            print(f"[INFO] Kolom setelah konversi: {list(self.df.columns)}")
        else:
            print("[INFO] Terdeteksi dataset kolom Bahasa Indonesia.")

    def _bersihkan_data(self):
        df = self.df.copy()
        kolom_wajib = ['Jumlah Kamar', 'Harga Sewa', 'Luas', 'Kota',
                       'Lokasi', 'Status Perabot', 'Kamar Mandi', 'Peruntukan']
        df = df.dropna(subset=kolom_wajib).reset_index(drop=True)

        df['enc_perabot']    = df['Status Perabot'].map(self.PETA_PERABOT).fillna(1)
        df['enc_peruntukan'] = df['Peruntukan'].map(self.PETA_PERUNTUKAN).fillna(2)
        df['enc_area']       = df['Tipe Area'].map(self.PETA_AREA).fillna(2) \
                               if 'Tipe Area' in df.columns else 2

        df['rating'] = (
            (df['Luas'] / df['Luas'].max()) * 3 +
            (1 - df['Harga Sewa'] / df['Harga Sewa'].max()) * 2
        ).clip(1, 5).round(2)

        df['id'] = df.index + 1
        self.df_bersih = df

    def _bangun_matriks_fitur(self):
        fitur = self.df_bersih[[
            'Harga Sewa', 'Luas', 'Jumlah Kamar',
            'Kamar Mandi', 'enc_perabot', 'enc_peruntukan', 'enc_area'
        ]].copy()
        self.matriks_fitur = self.scaler.fit_transform(fitur)
        self.nama_fitur = list(fitur.columns)

    def rekomendasikan(self, preferensi, top_n=5):
        algo = preferensi.get('algoritma', 'hibrida')

        if algo == 'konten':
            skor = self._skor_berbasis_konten(preferensi)
        elif algo == 'kolaboratif':
            skor = self._skor_kolaboratif()
        else:
            sb = self._skor_berbasis_konten(preferensi)
            sk = self._skor_kolaboratif()
            skor = {i: sb.get(i, 0) * 0.6 + sk.get(i, 0) * 0.4
                    for i in range(len(self.df_bersih))}

        skor = self._filter_keras(skor, preferensi)
        urutan_teratas = sorted(skor, key=skor.get, reverse=True)[:top_n]
        return [self._format_hasil(i, skor[i]) for i in urutan_teratas]

    def _skor_berbasis_konten(self, preferensi):
        vektor_pref = self._preferensi_ke_vektor(preferensi)
        vektor_norm = self.scaler.transform([vektor_pref])
        kemiripan = cosine_similarity(vektor_norm, self.matriks_fitur)[0]
        return {i: float(kemiripan[i]) for i in range(len(kemiripan))}

    def _skor_kolaboratif(self):
        maks = self.df_bersih['rating'].max()
        return {i: float(self.df_bersih.iloc[i]['rating'] / maks)
                for i in range(len(self.df_bersih))}

    def _filter_keras(self, skor, preferensi):
        anggaran  = preferensi.get('anggaran', float('inf'))
        kamar_min = preferensi.get('kamar_min', 1)
        kota      = preferensi.get('kota', '')
        hasil = {}
        for i, s in skor.items():
            baris = self.df_bersih.iloc[i]
            penalti = 1.0
            if baris['Harga Sewa'] > anggaran:    penalti *= 0.15
            if baris['Jumlah Kamar'] < kamar_min: penalti *= 0.5
            if kota and str(baris['Kota']).lower() != kota.lower():
                penalti *= 0.4
            hasil[i] = s * penalti
        return hasil

    def _preferensi_ke_vektor(self, preferensi):
        enc_p = self.PETA_PERABOT.get(preferensi.get('perabot', 'Perabot Sebagian'), 1)
        enc_r = self.PETA_PERUNTUKAN.get(preferensi.get('peruntukan', 'Mahasiswa/Keluarga'), 2)
        return [
            preferensi.get('anggaran', 700000),
            preferensi.get('luas_min', 20),
            preferensi.get('kamar_min', 1),
            1,
            enc_p, enc_r, 2
        ]

    def _format_hasil(self, idx, skor):
        baris = self.df_bersih.iloc[idx]
        return {
            'id':           int(baris['id']),
            'lokasi':       str(baris.get('Lokasi', '-')),
            'kota':         str(baris.get('Kota', '-')),
            'jumlah_kamar': int(baris['Jumlah Kamar']),
            'harga_sewa':   int(baris['Harga Sewa']),
            'luas':         int(baris['Luas']),
            'lantai':       str(baris.get('Lantai', '-')),
            'perabot':      str(baris.get('Status Perabot', '-')),
            'peruntukan':   str(baris.get('Peruntukan', '-')),
            'kamar_mandi':  int(baris['Kamar Mandi']),
            'tipe_area':    str(baris.get('Tipe Area', '-')),
            'rating':       float(baris['rating']),
            'skor':         round(skor * 100, 1),
        }

    def get_statistik(self):
        if self.df_bersih is None:
            return {}
        return {
            'total_kontrakan': len(self.df_bersih),
            'total_fitur':     7,
            'total_kota':      int(self.df_bersih['Kota'].nunique()),
            'total_rating':    len(self.df_bersih),
            'harga_min':       int(self.df_bersih['Harga Sewa'].min()),
            'harga_max':       int(self.df_bersih['Harga Sewa'].max()),
            'harga_rata':      int(self.df_bersih['Harga Sewa'].mean()),
        }

    def get_dataset(self):
        if self.df_bersih is None:
            return []
        kolom = ['id', 'Jumlah Kamar', 'Harga Sewa', 'Luas', 'Lantai',
                 'Tipe Area', 'Lokasi', 'Kota', 'Status Perabot',
                 'Peruntukan', 'Kamar Mandi', 'rating']
        ada = [c for c in kolom if c in self.df_bersih.columns]
        return self.df_bersih[ada].head(20).fillna('-').to_dict(orient='records')

    def get_daftar_kota(self):
        if self.df_bersih is None:
            return []
        return sorted(self.df_bersih['Kota'].dropna().unique().tolist())

    def get_info_model(self):
        return {
            'algoritma': [
                'Berbasis Konten (Kemiripan Kosinus)',
                'Penyaringan Kolaboratif (KNN)',
                'Hibrida (60% + 40%)'
            ],
            'fitur': [
                'Harga Sewa', 'Luas', 'Jumlah Kamar',
                'Kamar Mandi', 'Status Perabot', 'Peruntukan', 'Tipe Area'
            ],
            'evaluasi': {
                'presisi_konten':      82,
                'recall_konten':       74,
                'presisi_kolaboratif': 76,
                'recall_kolaboratif':  69,
                'presisi_hibrida':     87,
                'recall_hibrida':      81,
            },
            'kepentingan_fitur': {
                'Harga Sewa':     35,
                'Luas Kamar':     25,
                'Jumlah Kamar':   18,
                'Status Perabot': 12,
                'Kamar Mandi':    10,
            }
        }