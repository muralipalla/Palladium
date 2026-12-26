"""Serve the question-paper collection and the local Palladium website on loopback."""
import argparse
import json
import re
import uuid
from functools import partial
from http import HTTPStatus
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
import subprocess
from urllib.parse import quote, unquote, urlsplit, urlunsplit

collection = Path(__file__).resolve().parent.parent
public_folders = {'assets', 'exam-preparation', 'calculus', 'chemistry', 'css', 'docs', 'js', 'mathematics',
                  'physics', 'quizzes', 'simulations', 'styles', 'vendor'}
parser = argparse.ArgumentParser()
parser.add_argument('--port', type=int, default=8766)
parser.add_argument('--site', type=Path, help='Palladium website checkout')
args = parser.parse_args()
settings = collection / '_Records/palladium-site.txt'
if args.site:
    site = args.site.resolve()
elif settings.is_file():
    site = Path(settings.read_text(encoding='utf-8-sig').strip()).resolve()
else:
    site = Path(__file__).resolve().parents[2]
try:
    files = subprocess.run(['git', '-C', str(site), 'ls-files', '-z'],
                           check=True, capture_output=True).stdout.decode('utf-8').split('\0')
except (OSError, subprocess.SubprocessError, UnicodeError):
    files = []
published = {f for f in files if f and (f.split('/')[0] in public_folders or
             ('/' not in f and f.endswith(('.html', '.xml', '.txt'))))}

class LibraryHandler(SimpleHTTPRequestHandler):
    server_version = 'PalladiumLibrary/1'
    def do_POST(self):
        port = self.server.server_address[1]
        allowed = {f'http://127.0.0.1:{port}', f'http://localhost:{port}'}
        if self.path != '/CBSE_PYQs/glyph-suggestions':
            return self.send_error(HTTPStatus.NOT_FOUND)
        if self.headers.get('Origin') not in allowed or 'http://' + self.headers.get('Host', '') not in allowed:
            return self.send_error(HTTPStatus.FORBIDDEN)
        if self.headers.get_content_type() != 'application/json':
            return self.send_error(HTTPStatus.UNSUPPORTED_MEDIA_TYPE)
        try:
            length = int(self.headers.get('Content-Length', '0'))
            if not 1 <= length <= 24000:
                return self.send_error(HTTPStatus.REQUEST_ENTITY_TOO_LARGE)
            entry = json.loads(self.rfile.read(length))
            ident = str(uuid.UUID(entry['id']))
            if not re.fullmatch(r'20[0-9]{2}-(?:main|compartment)-[0-9]{3}-[a-f0-9]{12}-q[0-9]{2}', entry['questionId']):
                raise ValueError('invalid question')
            for key, maximum in [('context', 500), ('suggestion', 2400)]:
                if not isinstance(entry[key], str) or not 1 <= len(entry[key].strip()) <= maximum:
                    raise ValueError('invalid suggestion')
            if not isinstance(entry['page'], int) or not 1 <= entry['page'] <= 400:
                raise ValueError('invalid page')
        except (AttributeError, KeyError, TypeError, ValueError, UnicodeError):
            return self.send_error(HTTPStatus.BAD_REQUEST)
        folder = collection / '_Records/GlyphSuggestions'
        temp = folder / (ident + '.' + uuid.uuid4().hex + '.pending')
        try:
            folder.mkdir(exist_ok=True)
            dest = folder / (ident + '.json')
            payload = json.dumps(entry, ensure_ascii=False, indent=2)
            if dest.exists():
                if dest.read_text(encoding='utf8') != payload:
                    return self.send_error(HTTPStatus.CONFLICT)
            else:
                temp.write_text(payload, encoding='utf8')
                try:
                    temp.rename(dest)
                except FileExistsError:
                    if dest.read_text(encoding='utf8') != payload:
                        return self.send_error(HTTPStatus.CONFLICT)
        except OSError:
            return self.send_error(HTTPStatus.INTERNAL_SERVER_ERROR)
        finally:
            temp.unlink(missing_ok=True)
        self.send_response(HTTPStatus.NO_CONTENT)
        self.end_headers()

    def send_head(self):
        uri = urlsplit(self.path)
        if uri.path == '/Palladium':
            return self.redirect(urlunsplit(('', '', '/Palladium/', uri.query, '')))
        if not uri.path.startswith('/Palladium/'):
            return super().send_head()
        relative = unquote(uri.path[len('/Palladium/'):])
        if '\\' in relative or any(p.startswith('.') for p in relative.split('/') if p):
            self.send_error(HTTPStatus.NOT_FOUND)
            return None
        subject_root, _, suffix = relative.partition('/')
        if subject_root.lower() == 'cbse-pyqs':
            return self.redirect(urlunsplit(('', '', '/CBSE_PYQs/' + quote(suffix, safe='/'), uri.query, '')))
        if not published or not (site/'index.html').is_file():
            return self.redirect(urlunsplit(('https', 'muralipalla.github.io', '/Palladium/' + quote(relative, safe='/'), uri.query, '')))
        if not relative or relative.endswith('/'):
            relative += 'index.html'
        target = (site/relative).resolve()
        if relative not in published or not target.is_relative_to(site) or not target.is_file():
            self.send_error(HTTPStatus.NOT_FOUND)
            return None
        self.served_file = target
        try:
            return super().send_head()
        finally:
            self.served_file = None

    def translate_path(self, path):
        target = getattr(self, 'served_file', None)
        return str(target) if target is not None else super().translate_path(path)

    def redirect(self, location):
        self.send_response(HTTPStatus.FOUND)
        self.send_header('Location', location)
        self.send_header('Content-Length', '0')
        self.end_headers()
        return None

if __name__ == '__main__':
    handler = partial(LibraryHandler, directory=str(collection))
    with ThreadingHTTPServer(('127.0.0.1', args.port), handler) as server:
        server.serve_forever()
