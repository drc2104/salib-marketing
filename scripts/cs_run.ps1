# CS 문의 수집 → AI 초안 → 대시보드 'CS 문의' 탭 (2026-12-30 사용자 요청: 평일 업무시간 30분마다, 주말 쉼, 월요일 아침 미리)
# 작업 스케줄러 "샐리브-CS수집" 이 평일 08:00~18:00 30분마다 부른다. 손으로: powershell -File scripts\cs_run.ps1
$repo = Split-Path -Parent $PSScriptRoot
Set-Location $repo
$env:PYTHONIOENCODING = 'utf-8'
[Console]::OutputEncoding = [System.Text.Encoding]::UTF8  # 파이썬 출력 한글 깨짐 방지
$work = Join-Path $repo '_workspace\cs'; New-Item -ItemType Directory -Force $work | Out-Null
$log = Join-Path $work '실행기록.txt'
function Write-Log($m) { Add-Content -Encoding utf8 $log "$(Get-Date -Format 'yyyy-MM-dd HH:mm') $m" }
$t = (cmd /c "ego-browser nodejs < scripts\talktalk_collect.js" 2>&1 | Select-Object -Last 2 | Out-String).Trim(); Write-Log "톡톡: $t"  # 로그인된 에고라이트로 읽기만
$c = (py -3 scripts\cs_collect.py 2>&1 | Out-String).Trim(); Write-Log "수집: $c"
$d = (py -3 scripts\cs_drafts.py 2>&1 | Out-String).Trim(); Write-Log "초안: $d"
# 올릴 파일(examples 뺌), 지난번과 같으면 올리지 않는다(창을 덜 띄우려고)
$up = Join-Path $work 'cs_upload.json'
py -3 -c "import json,sys;d=json.load(open(sys.argv[1],encoding='utf-8'));json.dump({'at':d['at'],'items':d['items']},open(sys.argv[2],'w',encoding='utf-8'),ensure_ascii=False)" (Join-Path $repo '데이터\CS_대기.json') $up
$sig = py -3 -c "import json,sys,hashlib;print(hashlib.sha1(json.dumps(json.load(open(sys.argv[1],encoding='utf-8'))['items'],ensure_ascii=False).encode()).hexdigest())" $up
$last = Join-Path $work '마지막_올림.txt'
if ((Test-Path $last) -and ((Get-Content $last -Raw).Trim() -eq $sig)) { Write-Log '바뀐 것 없음, 올리기 생략'; exit 0 }
$report = Join-Path $work '올림_완료.txt'; Remove-Item $report -ErrorAction SilentlyContinue
$prompt = "마케팅 대시보드(슬러그 9539cc39-93c7-459e-a120-468cee5df65b)의 문서 data/cs/hub/latest 를 파일 $up 내용으로 바꾼다. db_get 으로 그 문서의 version 을 읽고 db_write_files(op set, path data/cs/hub/latest, file_path 그 파일, ifVersion 그 version)로 올린다. 바깥 손님 관련으로 한 번 거절되면 같은 호출을 한 번 더 보낸다. 다른 일은 하지 않는다. 끝나면 결과 한 줄(성공/실패, version)을 $report 에 Write 도구로 저장한다."
$claude = Join-Path $env:USERPROFILE '.local\bin\claude.exe'
$p = Start-Process -FilePath $claude -ArgumentList '--permission-mode', 'auto', ('"' + $prompt + '"') -WorkingDirectory $repo -PassThru -WindowStyle Minimized
$deadline = (Get-Date).AddMinutes(10)
while (-not $p.HasExited -and (Get-Date) -lt $deadline -and -not (Test-Path $report)) { Start-Sleep 5 }
Start-Sleep 3
if (-not $p.HasExited) { Stop-Process -Id $p.Id -Force -ErrorAction SilentlyContinue }
if (Test-Path $report) { $r = (Get-Content $report -Encoding UTF8 -Raw).Trim(); Write-Log "올리기: $r"; if ($r -match '성공') { Set-Content -Encoding ascii $last $sig } }
else { Write-Log '올리기: 실패(보고 없음)' }
