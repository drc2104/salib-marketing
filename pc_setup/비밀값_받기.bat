@echo off
chcp 65001 >nul
rem 깃허브의 암호화 묶음 + OneDrive 열쇠로 이 PC에 .env·블로그 팩토리 설정을 넣는다.
cd /d "%~dp0"
set KEY=%USERPROFILE%\OneDrive\클로드-공유\마케팅대시보드_집PC\bundle.key
py -3 -m pip install -q cryptography
py -3 secrets_bundle.py import "%KEY%" secrets\bundle.enc secrets_adapter.py
pause
