"""Local dev server for the portfolio: python tools/serve.py [port]

Same as `python -m http.server`, but tells the browser to check every file
before reusing it: unchanged files come back as a tiny 304 (fast), edited
ones are sent fresh, so every edit shows on a normal reload.

It also answers byte-range requests (HTTP 206), which the stock server does
not. Browsers need those to seek in video and audio: without them a click on
the timeline past the buffered part goes nowhere. GitHub Pages already does
this, so the live site behaves the same."""
import http.server, os, re, shutil, sys

RANGE = re.compile(r"bytes=(\d*)-(\d*)$")

class NoCache(http.server.SimpleHTTPRequestHandler):
    def end_headers(self):
        self.send_header("Cache-Control", "no-cache")
        self.send_header("Accept-Ranges", "bytes")
        super().end_headers()

    def send_head(self):
        m = RANGE.match(self.headers.get("Range", "").strip())
        path = self.translate_path(self.path)
        if not m or not os.path.isfile(path):
            return super().send_head()
        size = os.path.getsize(path)
        a, b = m.groups()
        if a == "":                      # bytes=-N : the last N bytes
            start, end = max(0, size - int(b or 0)), size - 1
        else:
            start, end = int(a), min(int(b), size - 1) if b else size - 1
        if start >= size or start > end:
            self.send_response(416)
            self.send_header("Content-Range", "bytes */%d" % size)
            self.end_headers()
            return None
        f = open(path, "rb")
        f.seek(start)
        self.send_response(206)
        self.send_header("Content-type", self.guess_type(path))
        self.send_header("Content-Range", "bytes %d-%d/%d" % (start, end, size))
        self.send_header("Content-Length", str(end - start + 1))
        self.end_headers()
        self._left = end - start + 1
        return f

    def copyfile(self, source, outputfile):
        left = getattr(self, "_left", None)
        if left is None:
            return shutil.copyfileobj(source, outputfile)
        self._left = None
        while left > 0:
            chunk = source.read(min(65536, left))
            if not chunk:
                break
            outputfile.write(chunk)
            left -= len(chunk)

    def handle_one_request(self):
        try:
            super().handle_one_request()
        except (ConnectionResetError, BrokenPipeError, ConnectionAbortedError):
            pass                         # the browser dropped a range it no longer wants

os.chdir(os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
port = int(os.environ.get("PORT") or (sys.argv[1] if len(sys.argv) > 1 else 4321))
http.server.ThreadingHTTPServer(("", port), NoCache).serve_forever()
