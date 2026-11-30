"""크롬 실행 파일 위치. 맥·윈도우·리눅스 어디서든 찾는다(환경 변수 CHROME 이 있으면 그것)."""
import os
import shutil

_CANDIDATES = [
    "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
    os.path.expandvars(r"%ProgramFiles%\Google\Chrome\Application\chrome.exe"),
    os.path.expandvars(r"%ProgramFiles(x86)%\Google\Chrome\Application\chrome.exe"),
    os.path.expandvars(r"%LOCALAPPDATA%\Google\Chrome\Application\chrome.exe"),
]


def find_chrome():
    if os.environ.get("CHROME"):
        return os.environ["CHROME"]
    for p in _CANDIDATES:
        if os.path.isfile(p):
            return p
    for name in ("google-chrome", "google-chrome-stable", "chromium", "chromium-browser", "chrome"):
        if shutil.which(name):
            return shutil.which(name)
    raise SystemExit("크롬을 찾지 못했습니다. 크롬을 설치하거나 환경 변수 CHROME 에 chrome 실행 파일 경로를 넣으세요.")


CHROME = find_chrome()

if __name__ == "__main__":
    print(CHROME)
