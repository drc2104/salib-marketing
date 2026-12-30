# 대시보드 아침 갱신을 Claude Code CLI로 돌린다 (2026-12-03, Claude 앱 예약 작업 대신).
# 윈도우 작업 스케줄러가 매일 5:00(-Slot review, 체험단 리뷰 수집 2026-12-21), 평일 8:30(-Slot 8), 10:30(-Slot 10), 주말 10:30(-Slot blog, 블로그 통계만)에 부른다. 손으로: powershell -File scripts\run_refresh.ps1 -Slot 10
# claude -p(무인 모드)에는 대시보드 도구(claude-artifacts)가 없어서, 대화형 claude 창을 띄우고
# 보고 파일이 생기면(또는 최대 시간이 지나면) 창을 닫는다.
param([ValidateSet('8','10','blog','review')][string]$Slot = '10', [int]$MaxMinutes = 100)

$repo = Split-Path -Parent $PSScriptRoot
Set-Location $repo
$day = Get-Date -Format 'yyyy-MM-dd'
$logDir = Join-Path $repo '_workspace\로그'
New-Item -ItemType Directory -Force $logDir | Out-Null
$report = "_workspace/로그/보고_${day}_${Slot}시.md"
$runLog = Join-Path $logDir '실행기록.txt'
Remove-Item (Join-Path $repo $report) -ErrorAction SilentlyContinue

$slotName = if ($Slot -eq 'blog') { '블로그 실행' } else { "${Slot}시 실행" }
$prompt = if ($Slot -eq 'review') { "체험단설문/새벽절차.md 를 읽고 그 절차대로 오늘($day) 새벽 리뷰 수집을 한다. 묻지 말고 끝까지 한다. 맨 마지막으로 보고를 $report 에 Write 도구로 저장한다(이 파일이 생기면 창이 닫힌다)." } else { $null }
if (-not $prompt) { $prompt = "이전/예약작업/salib-dashboard-refresh/SKILL.md 를 읽고 그 절차대로 오늘($day) '$slotName'을 한다. 묻지 말고 끝까지 한다. D 단계의 커밋·푸시까지 끝낸 뒤 맨 마지막으로 D 단계의 보고를 $report 에 Write 도구로 저장한다(이 파일이 생기면 창이 닫힌다)." }
$claude = Join-Path $env:USERPROFILE '.local\bin\claude.exe'

Add-Content -Encoding utf8 $runLog "$(Get-Date -Format 'yyyy-MM-dd HH:mm') 시작 ${Slot}시"
$p = Start-Process -FilePath $claude -ArgumentList '--chrome', '--permission-mode', 'auto', ('"' + $prompt + '"') -WorkingDirectory $repo -PassThru

$deadline = (Get-Date).AddMinutes($MaxMinutes)
while (-not $p.HasExited -and (Get-Date) -lt $deadline -and -not (Test-Path (Join-Path $repo $report))) { Start-Sleep 20 }
$done = Test-Path (Join-Path $repo $report)
if ($done) { Start-Sleep 30 }  # 보고 뒤 커밋·푸시가 끝날 틈
if (-not $p.HasExited) { Stop-Process -Id $p.Id -Force -ErrorAction SilentlyContinue }

$result = if ($done) { '완료' } elseif ($p.HasExited) { '창이 먼저 닫힘(보고 없음)' } else { "시간 초과(${MaxMinutes}분)" }
Add-Content -Encoding utf8 $runLog "$(Get-Date -Format 'yyyy-MM-dd HH:mm') 끝 ${Slot}시: $result"

# 새벽 리뷰 수집이 끝나면 결과 창을 띄워 둔다(12-22 지시 "결과 끝나면 창 열어줘"): 체험단 관리 사이트 + 보고 파일
if ($Slot -eq 'review') {
  Start-Process 'https://claude.ai/artifact/KRmYZzQiVhdCNDrtQpeffG'  # 12-30부터 체험단은 마케팅 대시보드 '리뷰·체험단' 탭
  if ($done) { Start-Process notepad.exe -ArgumentList ('"' + (Join-Path $repo $report) + '"') }
}
