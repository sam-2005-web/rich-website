import base64
import hashlib
import hmac
import json
import os
import secrets
import time
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import urlparse

ROOT = Path(__file__).resolve().parent
DATA_FILE = ROOT / 'data.json'
INDEX_FILE = ROOT / 'index.html'
SESSION_TTL_SECONDS = 60 * 60
ACTIVE_SESSIONS = {}
PBKDF2_ITERATIONS = 200_000

DEFAULT_DATA = {
    'gallery': [
        {'id': 'img-1', 'category': 'lifestyle', 'image': 'IMG_2119.JPG', 'caption': 'Lifestyle Portrait Session — A candid moment capturing authentic personality and elegance in natural light.'},
        {'id': 'img-2', 'category': 'lifestyle', 'image': 'IMG_2121.JPG', 'caption': 'Professional Lifestyle Photography — Capturing authentic moments and natural confidence.'},
        {'id': 'img-3', 'category': 'branding', 'image': 'IMG_2292.JPG', 'caption': 'Product & Branding Photography — Professional studio lighting and composition.'},
        {'id': 'img-4', 'category': 'branding', 'image': 'IMG_2295.JPG', 'caption': 'Branding & Product Photography — Sophisticated still-life composition.'},
        {'id': 'img-5', 'category': 'branding', 'image': 'IMG_2302.JPG', 'caption': 'Professional Product Shoot — Clean, minimalist styling and composition.'},
        {'id': 'img-6', 'category': 'photoshoot', 'image': '11.JPG', 'caption': 'Professional Photoshoot — Studio session with dynamic poses and professional lighting.'},
        {'id': 'img-7', 'category': 'photoshoot', 'image': '2.JPG', 'caption': 'Studio Photoshoot Session — High-quality portrait with professional composition.'},
        {'id': 'img-8', 'category': 'photoshoot', 'image': '569debde-3c88-4170-9960-cc373b0359c3.PNG', 'caption': 'Professional Photoshoot — Expertly composed studio portrait session.'},
        {'id': 'img-9', 'category': 'photoshoot', 'image': 'f0754b64-7203-4fca-af51-07673c70c499.PNG', 'caption': 'Studio Photoshoot — Professional portrait with striking lighting.'},
        {'id': 'img-10', 'category': 'photoshoot', 'image': '1779359493558.031.JPG', 'caption': 'Professional Photoshoot — High-end portrait with meticulous lighting.'},
        {'id': 'img-11', 'category': 'photoshoot', 'image': '1779359536607.568.JPG', 'caption': 'Studio Session — Professional poses and lighting techniques.'},
        {'id': 'img-12', 'category': 'photoshoot', 'image': '1779359610618.612.JPG', 'caption': 'Professional Photoshoot — Dynamic session with creative composition.'},
        {'id': 'img-13', 'category': 'events', 'image': 'IMG_1201.JPG', 'caption': 'Corporate Event Photography — Professional event coverage.'},
        {'id': 'img-15', 'category': 'events', 'image': '8.JPG', 'caption': 'Corporate & Events — Professional event documentation.'}
    ],
    'about': 'Professional photographer focused on elegant, timeless imagery. More content coming soon.',
    'admin': {}
}


def load_data():
    if not DATA_FILE.exists():
        save_data(DEFAULT_DATA)
        return DEFAULT_DATA.copy()

    try:
        with DATA_FILE.open('r', encoding='utf-8') as handle:
            data = json.load(handle)
            return {
                'gallery': data.get('gallery', []),
                'about': data.get('about', DEFAULT_DATA['about']),
                'admin': data.get('admin', {})
            }
    except Exception:
        save_data(DEFAULT_DATA)
        return DEFAULT_DATA.copy()


def save_data(data):
    if 'admin' not in data:
        data['admin'] = {}
    with DATA_FILE.open('w', encoding='utf-8') as handle:
        json.dump(data, handle, indent=2)


def password_configured(data):
    admin = data.get('admin', {})
    return bool(admin.get('password_hash') and admin.get('password_salt'))


def hash_password(password, salt=None):
    if salt is None:
        salt = secrets.token_bytes(16)
    key = hashlib.pbkdf2_hmac('sha256', password.encode('utf-8'), salt, PBKDF2_ITERATIONS)
    return {
        'password_salt': base64.b64encode(salt).decode('ascii'),
        'password_hash': base64.b64encode(key).decode('ascii')
    }


def is_valid_password(password, data):
    admin = data.get('admin', {})
    if not password or not password.strip() or not admin.get('password_hash'):
        return False

    try:
        salt = base64.b64decode(admin['password_salt'])
        expected = base64.b64decode(admin['password_hash'])
    except Exception:
        return False

    key = hashlib.pbkdf2_hmac('sha256', password.strip().encode('utf-8'), salt, PBKDF2_ITERATIONS)
    return hmac.compare_digest(key, expected)


def create_session_token():
    token = secrets.token_urlsafe(32)
    ACTIVE_SESSIONS[token] = int(time.time()) + SESSION_TTL_SECONDS
    return token


def is_session_valid(token):
    if not token:
        return False
    expires_at = ACTIVE_SESSIONS.get(token)
    if not expires_at:
        return False
    if int(time.time()) >= expires_at:
        ACTIVE_SESSIONS.pop(token, None)
        return False
    return True


class StudioHandler(BaseHTTPRequestHandler):
    def _send_json(self, payload, status=200):
        body = json.dumps(payload).encode('utf-8')
        self.send_response(status)
        self.send_header('Content-Type', 'application/json')
        self.send_header('Content-Length', str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def _get_request_token(self):
        auth_header = self.headers.get('Authorization', '')
        if auth_header.startswith('Bearer '):
            return auth_header[7:].strip()

        cookie_header = self.headers.get('Cookie', '')
        for part in cookie_header.split(';'):
            if part.strip().startswith('admin_session='):
                return part.split('=', 1)[1].strip()
        return ''

    def _require_admin(self):
        return is_session_valid(self._get_request_token())

    def do_GET(self):
        parsed = urlparse(self.path)
        if parsed.path == '/api/content':
            self._send_json(load_data())
            return

        if parsed.path == '/api/admin/status':
            self._send_json({'hasPassword': password_configured(load_data())})
            return

        if parsed.path == '/api/admin/verify':
            self._send_json({'authenticated': self._require_admin()})
            return

        if parsed.path.startswith('/api/'):
            self._send_json({'error': 'Not found'}, 404)
            return

        file_path = (ROOT / parsed.path.lstrip('/')).resolve()
        if ROOT not in file_path.parents and file_path != ROOT:
            self._send_json({'error': 'Not found'}, 404)
            return
        if file_path.is_dir():
            file_path = file_path / 'index.html'

        if file_path.exists() and file_path.is_file():
            self.send_response(200)
            content_type = 'text/html; charset=utf-8'
            if file_path.suffix == '.css':
                content_type = 'text/css; charset=utf-8'
            elif file_path.suffix == '.js':
                content_type = 'application/javascript; charset=utf-8'
            elif file_path.suffix == '.png':
                content_type = 'image/png'
            elif file_path.suffix == '.jpg' or file_path.suffix == '.jpeg':
                content_type = 'image/jpeg'
            elif file_path.suffix == '.svg':
                content_type = 'image/svg+xml'
            elif file_path.suffix == '.webp':
                content_type = 'image/webp'
            elif file_path.suffix == '.heic':
                content_type = 'image/heic'
            self.send_header('Content-Type', content_type)
            self.send_header('Content-Length', str(file_path.stat().st_size))
            self.end_headers()
            self.wfile.write(file_path.read_bytes())
            return

        self.send_response(200)
        self.send_header('Content-Type', 'text/html; charset=utf-8')
        self.end_headers()
        self.wfile.write(INDEX_FILE.read_bytes())

    def do_POST(self):
        parsed = urlparse(self.path)
        length = int(self.headers.get('Content-Length', 0))
        body = self.rfile.read(length).decode('utf-8')

        if parsed.path == '/api/admin/setup':
            payload = json.loads(body or '{}')
            data = load_data()
            if password_configured(data):
                self._send_json({'error': 'Admin password already configured.'}, 403)
                return
            password = str(payload.get('password') or '').strip()
            if not password:
                self._send_json({'error': 'Invalid password.'}, 400)
                return
            data['admin'] = hash_password(password)
            save_data(data)
            self._send_json({'ok': True, 'token': create_session_token()})
            return

        if parsed.path == '/api/admin/login':
            payload = json.loads(body or '{}')
            data = load_data()
            if not password_configured(data):
                self._send_json({'error': 'Admin password not configured.'}, 400)
                return
            if is_valid_password(payload.get('password'), data):
                self._send_json({'ok': True, 'token': create_session_token()})
                return
            self._send_json({'error': 'Unauthorized'}, 401)
            return

        if parsed.path == '/api/admin/reset':
            if not self._require_admin():
                self._send_json({'error': 'Unauthorized'}, 401)
                return
            payload = json.loads(body or '{}')
            password = str(payload.get('password') or '').strip()
            if not password:
                self._send_json({'error': 'Invalid password.'}, 400)
                return
            data = load_data()
            data['admin'] = hash_password(password)
            save_data(data)
            self._send_json({'ok': True})
            return

        if parsed.path == '/api/admin/logout':
            token = self._get_request_token()
            if token:
                ACTIVE_SESSIONS.pop(token, None)
            self._send_json({'ok': True})
            return

        if parsed.path == '/api/gallery':
            if not self._require_admin():
                self._send_json({'error': 'Unauthorized'}, 401)
                return

            payload = json.loads(body or '{}')
            data = load_data()
            new_item = {
                'id': payload.get('id') or f"img-{int(time.time() * 1000)}",
                'category': payload.get('category', 'photoshoot'),
                'image': payload.get('image', ''),
                'caption': payload.get('caption', 'New gallery image')
            }
            data['gallery'].insert(0, new_item)
            save_data(data)
            self._send_json(data['gallery'])
            return

        if parsed.path == '/api/about':
            if not self._require_admin():
                self._send_json({'error': 'Unauthorized'}, 401)
                return

            payload = json.loads(body or '{}')
            data = load_data()
            data['about'] = payload.get('about', data['about'])
            save_data(data)
            self._send_json({'about': data['about']})
            return

        self._send_json({'error': 'Not found'}, 404)

    def do_DELETE(self):
        parsed = urlparse(self.path)
        if parsed.path.startswith('/api/gallery/'):
            if not self._require_admin():
                self._send_json({'error': 'Unauthorized'}, 401)
                return

            item_id = parsed.path.split('/')[-1]
            data = load_data()
            data['gallery'] = [item for item in data['gallery'] if item.get('id') != item_id]
            save_data(data)
            self._send_json(data['gallery'])
            return

        self._send_json({'error': 'Not found'}, 404)


if __name__ == '__main__':
    host = '0.0.0.0'
    port = int(os.environ.get('PORT', 3000))
    server = ThreadingHTTPServer((host, port), StudioHandler)
    print(f'Server running at http://localhost:{port}')
    server.serve_forever()
