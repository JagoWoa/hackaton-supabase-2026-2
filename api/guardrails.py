"""Authenticated private service used only by the Supabase Edge Function."""
import hashlib
import hmac
import json
import os
import time
from http.server import BaseHTTPRequestHandler

class handler(BaseHTTPRequestHandler):
    def log_message(self, *_):
        pass

    def reply(self, status, payload):
        data = json.dumps(payload).encode()
        self.send_response(status)
        self.send_header('Content-Type', 'application/json')
        self.send_header('Cache-Control', 'no-store')
        self.send_header('Content-Length', str(len(data)))
        self.end_headers()
        self.wfile.write(data)

    def do_POST(self):
        try:
            secret = os.environ.get('GUARDRAILS_SHARED_SECRET', '')
            if not secret:
                return self.reply(503, {'error': 'Service is not configured'})
            size = int(self.headers.get('Content-Length', '0'))
            if size < 1 or size > 65536:
                return self.reply(413, {'error': 'Invalid payload size'})
            raw = self.rfile.read(size)
            timestamp = self.headers.get('x-guardrails-timestamp', '')
            signature = self.headers.get('x-guardrails-signature', '')
            if not timestamp.isdigit() or abs(time.time() - int(timestamp)) > 90:
                return self.reply(401, {'error': 'Unauthorized'})
            expected = hmac.new(secret.encode(), timestamp.encode() + b'.' + raw, hashlib.sha256).hexdigest()
            if not hmac.compare_digest(signature, expected):
                return self.reply(401, {'error': 'Unauthorized'})
            data = json.loads(raw)
            if not isinstance(data, dict) or data.get('phase') not in ('input', 'output') or not isinstance(data.get('text'), str) or not 1 <= len(data['text']) <= 30000:
                return self.reply(400, {'error': 'Invalid check'})
            from security.nemo import check_text
            return self.reply(200, check_text(data['phase'], data['text']))
        except (ValueError, TypeError):
            return self.reply(400, {'error': 'Invalid check'})
        except Exception as exc:
            # Only the exception type is logged, never the body or credentials.
            print('guardrails_check_failed:', type(exc).__name__)
            return self.reply(503, {'error': 'Guardrails unavailable'})
