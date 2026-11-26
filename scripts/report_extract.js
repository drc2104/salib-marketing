// 실적센터 일일 리포트(https://drc-siljeok.vercel.app/report/daily/) 화면에서 실행해 JSON 을 돌려준다.
// 내장 브라우저 javascript_tool 로 이 파일 내용을 그대로 실행한다. 읽기만 하고 아무것도 누르지 않는다.
(() => {
  const txt = (el) => (el ? el.textContent.replace(/\s+/g, ' ').trim() : '');
  const out = { 제목: document.title, 읽은시각: new Date().toISOString(), 결론: '', 현안: [], 표: {} };
  // 결론: 화면 글자에서 '결론 —' 줄 다음, 첫 현안 번호(01) 전까지
  const lines = document.body.innerText.split('\n').map((s) => s.trim()).filter(Boolean);
  const i0 = lines.findIndex((s) => /^결론\s*[—-]/.test(s));
  if (i0 >= 0) {
    out.결론제목 = lines[i0];
    const rest = [];
    for (const s of lines.slice(i0 + 1)) { if (/^0\d$/.test(s)) break; rest.push(s); }
    out.결론 = rest.join('\n');
  }
  // 현안 카드: '긴급|주의|참고' 표시가 있는 블록
  document.querySelectorAll('details, article, li, div').forEach((el) => {
    if (out.현안.length >= 12 || el.children.length > 12) return;
    const t = txt(el);
    const m = t.match(/^(\d{2})\s*(긴급|주의|참고)\s*(.+?)\s*(결정함 · 진행 중|R\d 결정 대기|바로 조치|결정 대기)/);
    if (m && !out.현안.some((x) => x.번호 === m[1])) out.현안.push({ 번호: m[1], 등급: m[2], 제목: m[3], 상태: m[4] });
  });
  // 표: 접힌 것도 포함, 머리말은 summary 또는 바로 앞 제목
  const keep = /스마트스토어 방문|제품별 7일|본전 아래|검색어 —|품절 예상|채널별 숫자/;  // 마케팅에 쓰는 표만
  document.querySelectorAll('table').forEach((t, i) => {
    const cap = txt(t.closest('details')?.querySelector('summary')).replace(/^▽/, '') || txt(t.previousElementSibling) || `표${i}`;
    if (!keep.test(cap)) return;
    out.표[cap.slice(0, 40)] = [...t.rows].map((r) => [...r.cells].map(txt));
  });
  return JSON.stringify(out);
})();
