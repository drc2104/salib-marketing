"""대시보드/index.html 을 대시보드 저장소에 올릴 JSON({"text": ...})으로 만든다.
사용: python3 scripts/pack_page.py <출력 경로>"""
import json, sys
from pathlib import Path
root = Path(__file__).resolve().parent.parent
json.dump({"text": (root / "대시보드/index.html").read_text(encoding="utf-8")},
          open(sys.argv[1], "w", encoding="utf-8"), ensure_ascii=False)
