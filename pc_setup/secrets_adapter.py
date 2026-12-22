# -*- coding: utf-8 -*-
"""마케팅 대시보드 비밀값 묶음 어댑터(secrets_bundle.py 가 부른다). 값은 찍지 않는다.

옮기는 것: 저장소 .env(네이버 API 키), 블로그 팩토리 설정 2개(브랜드·정보형 블로그 통계 수집용 키·아이디).
받을 때 이미 있는 파일은 <이름>.bak 으로 남기고 덮어쓴다.
"""
import os
from pathlib import Path

HOME = Path(os.environ.get("USERPROFILE") or Path.home())
REPO = Path(__file__).resolve().parents[1]


def files() -> dict:
    return {
        "salib_env": REPO / ".env",
        "blogfactory_config": HOME / "BlogFactory" / "config.json",
        "blogfactory_info_config": HOME / "BlogFactory_info" / "config.json",
    }


def dump() -> dict:
    return {k: p.read_text(encoding="utf-8") for k, p in files().items() if p.exists()}


def load(data: dict) -> None:
    for k, p in files().items():
        if k not in data:
            continue
        p.parent.mkdir(parents=True, exist_ok=True)
        if p.exists() and p.read_text(encoding="utf-8") != data[k]:
            p.replace(p.with_name(p.name + ".bak"))
        p.write_text(data[k], encoding="utf-8")
        print(f"[비밀값] 넣음: {k}")
