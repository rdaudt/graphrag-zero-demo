"""Run in its own terminal (NOT under the debugger): python viewer.py
It is a separate process so it stays responsive while the script is paused."""
import json
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import parse_qs, urlparse

PAGE = Path(__file__).with_name("viewer.html")
events, run = [], 0


class Handler(BaseHTTPRequestHandler):
    def do_POST(self):
        global run
        event = json.loads(self.rfile.read(int(self.headers["Content-Length"])))
        if event["kind"] == "reset":
            events.clear()
            run += 1
        events.append(event)
        self.send_response(204)
        self.end_headers()

    def do_GET(self):
        url = urlparse(self.path)
        if url.path == "/events":
            q = parse_qs(url.query)
            since = int(q["since"][0]) if int(q["run"][0]) == run else 0
            self.reply(json.dumps({"run": run, "events": events[since:], "next": len(events)}).encode(), "application/json")
        else:
            self.reply(PAGE.read_bytes(), "text/html; charset=utf-8")

    def reply(self, body, content_type):
        self.send_response(200)
        self.send_header("Content-Type", content_type)
        self.send_header("Cache-Control", "no-store")
        self.end_headers()
        self.wfile.write(body)

    def log_message(self, *args):
        pass


print("Viewer: http://127.0.0.1:8765")
ThreadingHTTPServer(("127.0.0.1", 8765), Handler).serve_forever()
