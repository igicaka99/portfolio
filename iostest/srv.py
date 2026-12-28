import http.server
class H(http.server.SimpleHTTPRequestHandler):
  def do_POST(s):
    b=s.rfile.read(int(s.headers['Content-Length']));open('out/log.txt','ab').write(b+b'\n');s.send_response(200);s.end_headers()
  def end_headers(s):s.send_header('Cache-Control','no-store');super().end_headers()
http.server.ThreadingHTTPServer(('',8000),H).serve_forever()
