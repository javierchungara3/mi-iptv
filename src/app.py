import os
import glob
from flask import Flask, render_template, jsonify

app = Flask(__name__, template_folder='../templates')

def parse_m3u(filepath):
    channels = []
    if not os.path.exists(filepath):
        return channels
    with open(filepath, 'r', encoding='utf-8', errors='ignore') as f:
        lines = [line.strip() for line in f if line.strip()]
    for i in range(len(lines)):
        if lines[i].startswith('#EXTINF:'):
            name = lines[i].split(',')[-1]
            url = lines[i+1] if i+1 < len(lines) and not lines[i+1].startswith('#') else ''
            if url:
                channels.append({'name': name, 'url': url})
    return channels

@app.route('/')
def index():
    listas = [os.path.basename(f) for f in glob.glob('listas/*.m3u')]
    return render_template('index.html', listas=sorted(listas))

@app.route('/api/canales/<lista>')
def get_canales(lista):
    if not lista.endswith('.m3u') or '/' in lista:
        return jsonify([])
    return jsonify(parse_m3u(lista))

if __name__ == '__main__':
    app.run(host='0.0.0.0', port=5000)
