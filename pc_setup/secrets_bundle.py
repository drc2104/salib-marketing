# -*- coding: utf-8 -*-
"""비밀값을 두 PC 사이에서 옮기는 암호화 묶음(스킬 '두PC깃허브' 공용).

    python secrets_bundle.py export|import|list <열쇠파일> <묶음파일> <어댑터.py>

- 묶음(secrets/bundle.enc)은 깃허브에, 열쇠(bundle.key)는 OneDrive 공유 폴더에만 둔다. 둘 중 하나만으로는 못 연다.
- 프로젝트마다 어댑터(pc_setup/secrets_adapter.py)에 두 함수만 둔다:
      dump() -> dict        이 PC 보관소(윈도우 암호화 등)에서 옮길 값을 꺼낸다(PC마다 새로 만드는 값은 빼기)
      load(data: dict)      받은 값을 이 PC 보관소에 다시 저장한다(이 PC 윈도우 계정으로 다시 암호화)
- 값은 화면·기록에 절대 찍지 않는다(이름만). 종료 코드 0 정상, 1 오류, 3 열쇠·묶음 없음
- 시험용: PC_HOME 이 있으면 USERPROFILE 을 그 폴더로 바꿔 실제 보관소를 건드리지 않는다.
"""
from __future__ import annotations

import importlib.util
import json
import os
import sys
from pathlib import Path

if os.environ.get("PC_HOME"):
    os.environ["USERPROFILE"] = os.environ["PC_HOME"]
    os.environ["HOME"] = os.environ["PC_HOME"]


def fernet(key_path: Path, create: bool):
    from cryptography.fernet import Fernet
    if not key_path.exists():
        if not create:
            return None
        key_path.parent.mkdir(parents=True, exist_ok=True)
        key_path.write_bytes(Fernet.generate_key())
    return Fernet(key_path.read_bytes().strip())


def adapter(path: Path):
    root = path.resolve().parents[1]
    sys.path.insert(0, str(root))
    spec = importlib.util.spec_from_file_location("secrets_adapter", path)
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    return mod


def names(d: dict) -> str:
    out = []
    for k, v in sorted(d.items()):
        out.append(f"{k}({len(v)})" if isinstance(v, (dict, list)) else k)
    return ", ".join(out) or "없음"


def main(cmd: str, key: Path, bundle: Path, ad: Path) -> int:
    if cmd == "export":
        data = {k: v for k, v in adapter(ad).dump().items() if v}
        f = fernet(key, create=True)
        bundle.parent.mkdir(parents=True, exist_ok=True)
        bundle.write_bytes(f.encrypt(json.dumps(data, ensure_ascii=False).encode("utf-8")))
        print(f"[비밀값] 묶었습니다: {names(data)}")
        return 0
    f = fernet(key, create=False)
    if f is None:
        print(f"[비밀값] 열쇠 파일이 없습니다: {key}")
        return 3
    if not bundle.exists():
        print("[비밀값] 묶음 파일이 없습니다(아직 올린 비밀값 없음).")
        return 3
    data = json.loads(f.decrypt(bundle.read_bytes()).decode("utf-8"))
    if cmd == "list":
        print(f"[비밀값] 묶음 안: {names(data)}")
        return 0
    adapter(ad).load(data)
    print(f"[비밀값] 이 PC 보관소에 넣었습니다: {names(data)}")
    return 0


if __name__ == "__main__":
    sys.stdout.reconfigure(encoding="utf-8")
    if len(sys.argv) != 5 or sys.argv[1] not in ("export", "import", "list"):
        print(__doc__)
        raise SystemExit(1)
    try:
        raise SystemExit(main(sys.argv[1], Path(sys.argv[2]), Path(sys.argv[3]), Path(sys.argv[4])))
    except SystemExit:
        raise
    except Exception as e:      # 값이 섞일 수 있는 상세는 찍지 않는다
        print(f"[비밀값] 실패: {type(e).__name__}")
        raise SystemExit(1)
