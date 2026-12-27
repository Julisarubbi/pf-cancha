# Un servidor para probar cómo abre PF Cancha con mala señal y cómo le llega una versión nueva (pruebas/tmp/v20/red.mjs).
# Sirve /tmp/v20/A o /tmp/v20/B, y contesta siempre «volvé a preguntar» (como GitHub Pages pasados sus 10 minutos).
#   /__modo?dir=A|B&d=<segundos que tarda cada pedido>&e=<1: contesta 503>&falla=<texto: los archivos que lo tienen dan 500>
#           &apagado=<1: sin señal: corta cada pedido sin contestar nada>
#           &otra=<1: sw.js sale con un renglón más: la misma versión, que el navegador instala de nuevo>
#   /__cuenta  → cuántos archivos se pidieron desde el último /__modo, y cuáles
import http.server, time, sys, os, json, urllib.parse as u
M = {'dir': 'A', 'd': 0.0, 'e': 0, 'falla': '', 'apagado': 0, 'otra': 0, 'pedidos': []}
class H(http.server.SimpleHTTPRequestHandler):
    def log_message(s, *a): pass
    def translate_path(s, path):
        return os.path.join('/tmp/v20', M['dir'], u.unquote(u.urlparse(path).path).lstrip('/'))
    def end_headers(s):
        s.send_header('Cache-Control', 'max-age=0'); super().end_headers()
    def do_GET(s):
        q = u.urlparse(s.path)
        if q.path == '/__modo':
            k = u.parse_qs(q.query)
            M.update(dir=k.get('dir', [M['dir']])[0], d=float(k.get('d', ['0'])[0]), e=int(k.get('e', ['0'])[0]), falla=k.get('falla', [''])[0], apagado=int(k.get('apagado', ['0'])[0]), otra=int(k.get('otra', ['0'])[0]), pedidos=[])
            s.send_response(200); s.end_headers(); return
        if q.path == '/__cuenta':
            s.send_response(200); s.send_header('Content-Type', 'application/json'); s.end_headers(); s.wfile.write(json.dumps(M['pedidos']).encode()); return
        if M['apagado']:
            s.close_connection = True
            try: s.connection.shutdown(2)
            except OSError: pass
            return
        M['pedidos'].append(q.path)
        if M['d']: time.sleep(M['d'])
        if M['e'] or (M['falla'] and M['falla'] in q.path):
            s.send_response(503 if M['e'] else 500); s.send_header('Content-Type', 'text/html'); s.end_headers(); s.wfile.write(b'<h1>error del servidor</h1>'); return
        if M['otra'] and q.path.endswith('/sw.js'): # la misma versión, con un renglón más: el navegador la instala de nuevo
            t = open(s.translate_path(s.path), 'rb').read() + b'\n// la misma, otra vez\n'
            s.send_response(200); s.send_header('Content-Type', 'text/javascript'); s.send_header('Content-Length', str(len(t))); s.end_headers(); s.wfile.write(t); return
        super().do_GET()
http.server.ThreadingHTTPServer(('', int(sys.argv[1]) if len(sys.argv) > 1 else 8799), H).serve_forever()
