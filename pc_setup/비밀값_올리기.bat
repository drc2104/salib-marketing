@echo off
chcp 65001 >nul
rem 키·비번을 바꾼 뒤 실행: 이 PC의 .env·블로그 팩토리 설정을 다시 암호화해 묶음을 갱신한다(그다음 git 커밋·push).
cd /d "%~dp0"
set KEY=%USERPROFILE%\OneDrive\클로드-공유\마케팅대시보드_집PC\bundle.key
py -3 secrets_bundle.py export "%KEY%" secrets\bundle.enc secrets_adapter.py
pause
