// 구글 Apps Script: 체험단 설문 응답 저장소
// 1) 구글 시트 새로 만들기 → 확장 프로그램 → Apps Script → 이 코드 붙여 넣기
// 2) 프로젝트 설정 → 스크립트 속성에 ADMIN_KEY = (관리자 비밀번호) 추가
// 3) 배포 → 새 배포 → 웹 앱, 실행: 나, 액세스: 모든 사용자 → 웹 앱 URL을 config.js endpoint에 넣기
function sheet_() {
  const sh = SpreadsheetApp.getActiveSpreadsheet().getSheetByName('응답') || SpreadsheetApp.getActiveSpreadsheet().insertSheet('응답');
  if (sh.getLastRow() === 0) sh.appendRow(['받은시각', '관리번호', '제품', '응답일', '응답JSON']);
  return sh;
}
function doPost(e) {
  const r = JSON.parse(e.postData.contents);
  if (!r.i || !r.p || !r.a) return ContentService.createTextOutput('bad');
  const json = JSON.stringify(r);
  if (json.length > 20000) return ContentService.createTextOutput('too big');
  sheet_().appendRow([new Date(), String(r.i).slice(0, 40), String(r.p).slice(0, 20), String(r.d || '').slice(0, 10), json]);
  return ContentService.createTextOutput('ok');
}
function doGet(e) {
  const key = PropertiesService.getScriptProperties().getProperty('ADMIN_KEY');
  if (!key || e.parameter.key !== key) return ContentService.createTextOutput('[]').setMimeType(ContentService.MimeType.JSON);
  const rows = sheet_().getDataRange().getValues().slice(1);
  const latest = {}; // 같은 관리번호는 마지막 응답만
  rows.forEach(x => { try { latest[x[1]] = JSON.parse(x[4]); } catch (err) {} });
  return ContentService.createTextOutput(JSON.stringify(Object.values(latest))).setMimeType(ContentService.MimeType.JSON);
}
