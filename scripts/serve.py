#!/usr/bin/env python3
import http.server
import socketserver
import sys
import os

PORT = int(os.environ.get('PORT', '8080'))
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..'))


class Handler(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=ROOT, **kwargs)

    def guess_type(self, path):
        base, ext = os.path.splitext(path)
        if ext == '.webmanifest':
            return 'application/manifest+json'
        if ext == '.js':
            return 'text/javascript'
        return super().guess_type(path)

    def end_headers(self):
        self.send_header('Service-Worker-Allowed', '/')
        if self.path.endswith('.webmanifest'):
            self.send_header('X-Content-Type-Options', 'nosniff')
        super().end_headers()


with socketserver.TCPServer(('', PORT), Handler) as httpd:
    print(f"Serving at http://localhost:{PORT}")
    try:
        httpd.serve_forever()
    except KeyboardInterrupt:
        print('\nShutting down…')
