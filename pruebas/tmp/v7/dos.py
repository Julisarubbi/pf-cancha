# El puerto 8793 de las pruebas: sirve la copia con el cambio (/tmp/v1/lote3) o, mientras /tmp/v7/cual diga «pub», la versión
# publicada (/tmp/v1/antes). Lo usa version.mjs para abrir en la versión nueva una ronda editada en la publicada (mismo puerto:
# lo guardado en el navegador es el mismo).   python3 /tmp/v7/dos.py &
import http.server, os, urllib.parse as u
class H(http.server.SimpleHTTPRequestHandler):
    def log_message(s, *a): pass
    def translate_path(s, path):
        try: cual = open('/tmp/v7/cual').read().strip()
        except OSError: cual = ''
        return os.path.join('/tmp/v1/antes' if cual == 'pub' else '/tmp/v1/lote3', u.unquote(u.urlparse(path).path).lstrip('/'))
    def end_headers(s):
        s.send_header('Cache-Control', 'no-store'); super().end_headers()
http.server.ThreadingHTTPServer(('', 8793), H).serve_forever()
