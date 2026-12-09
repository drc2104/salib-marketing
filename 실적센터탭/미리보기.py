"""실적센터 탭을 이 PC에서 미리 보는 시험 서버 (파이썬 표준 라이브러리만).

실행: python 실적센터탭/미리보기.py  → 브라우저에서 http://localhost:8765/salib/
/api/salib 를 깃허브 대신 이 저장소의 파일로 흉내 낸다. 저장하면 실적센터탭/store/*.json 이 바로 바뀐다(커밋은 안 함).
"""
import json
import os
import re
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import parse_qs, urlparse

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
MAP = json.load(open(os.path.join(HERE, "api", "salib-files.json"), encoding="utf-8"))
ID_RE = re.compile(r"^[\w.\-가-힣]{1,80}$")


def path_of(f):
    if f in MAP["files"]:
        return os.path.join(ROOT, MAP["files"][f]), "text/csv; charset=utf-8"
    if f in MAP["store"]:
        return os.path.join(ROOT, MAP["storeDir"], f + ".json"), "application/json; charset=utf-8"
    return None, None


class H(BaseHTTPRequestHandler):
    def send(self, code, body, ctype="application/json; charset=utf-8"):
        b = body if isinstance(body, bytes) else body.encode("utf-8")
        self.send_response(code)
        self.send_header("Content-Type", ctype)
        self.send_header("Cache-Control", "no-store")
        self.end_headers()
        self.wfile.write(b)

    def do_GET(self):
        u = urlparse(self.path)
        if u.path in ("/salib", "/salib/", "/salib/index.html"):
            return self.send(200, open(os.path.join(HERE, "index.html"), "rb").read(), "text/html; charset=utf-8")
        if u.path == "/api/salib":
            p, ctype = path_of(parse_qs(u.query).get("f", [""])[0])
            if not p:
                return self.send(400, '{"error":"모르는 자료"}')
            if not os.path.exists(p):
                return self.send(404, '{"error":"파일 없음"}')
            return self.send(200, open(p, "rb").read(), ctype)
        self.send(404, "없음", "text/plain; charset=utf-8")

    def do_POST(self):
        if urlparse(self.path).path != "/api/salib":
            return self.send(404, "{}")
        try:
            q = json.loads(self.rfile.read(int(self.headers.get("Content-Length", 0))) or b"{}")
        except ValueError:
            return self.send(400, '{"error":"잘못된 요청"}')
        c, i, op, data = q.get("c"), str(q.get("id") or ""), q.get("op"), q.get("data")
        if c not in MAP["store"] or not ID_RE.match(i) or op not in ("set", "update") or not isinstance(data, dict):
            return self.send(400, '{"error":"잘못된 요청"}')
        p, _ = path_of(c)
        allrows = json.load(open(p, encoding="utf-8")) if os.path.exists(p) else {}
        allrows[i] = {**allrows.get(i, {}), **data} if op == "update" else data
        with open(p, "w", encoding="utf-8", newline="\n") as fh:
            fh.write(json.dumps(allrows, ensure_ascii=False, indent=1) + "\n")
        self.send(200, json.dumps({"ok": True, "row": {"id": i, **allrows[i]}}, ensure_ascii=False))


if __name__ == "__main__":
    port = int(os.environ.get("PORT", "8765"))
    print(f"http://localhost:{port}/salib/")
    ThreadingHTTPServer(("127.0.0.1", port), H).serve_forever()
