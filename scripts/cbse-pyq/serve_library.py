"""Serve the question-paper collection and the local Palladium website on loopback."""
import argparse
from functools import partial
from http import HTTPStatus
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
import subprocess
from urllib.parse import quote, unquote, urlsplit, urlunsplit

collection = Path(__file__).resolve().parent.parent
public_folders = {'assets', 'calculus', 'chemistry', 'css', 'docs', 'js', 'mathematics',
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
