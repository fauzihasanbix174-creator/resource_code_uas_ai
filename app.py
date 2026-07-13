from flask import Flask, render_template, request, jsonify
from rekomendasi import SistemRekomendasi

app = Flask(__name__)

sistem = SistemRekomendasi(data_path='data/dataset_kontrakan_tegal.csv')
sistem.latih()

@app.route('/')
def beranda():
    statistik = sistem.get_statistik()
    kota_list = sistem.get_daftar_kota()
    return render_template('beranda.html', statistik=statistik, kota_list=kota_list)

@app.route('/api/rekomendasi', methods=['POST'])
def rekomendasi():
    data = request.get_json()
    preferensi = {
        'kota':       data.get('kota', ''),
        'anggaran':   int(data.get('anggaran', 700000)),
        'kamar_min':  int(data.get('kamar_min', 1)),
        'luas_min':   int(data.get('luas_min', 20)),
        'perabot':    data.get('perabot', 'Perabot Sebagian'),
        'peruntukan': data.get('peruntukan', 'Mahasiswa/Keluarga'),
        'algoritma':  data.get('algoritma', 'hibrida'),
    }
    hasil = sistem.rekomendasikan(preferensi, top_n=5)
    return jsonify({'status': 'ok', 'hasil': hasil})

@app.route('/api/dataset')
def dataset():
    return jsonify(sistem.get_dataset())

@app.route('/api/statistik')
def statistik():
    return jsonify(sistem.get_statistik())

@app.route('/api/info-model')
def info_model():
    return jsonify(sistem.get_info_model())

if __name__ == '__main__':
    app.run(debug=True, port=5000)
