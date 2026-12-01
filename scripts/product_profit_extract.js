// 실적센터 마케팅 상세(https://drc-siljeok.vercel.app/#/mkt)에서 javascript_tool 로 이 파일 내용을 그대로 실행한다. 읽기만 한다.
// 하위 탭(상품·공헌이익 등)은 화면에 모두 들어 있고 보이기만 바뀌므로 아무것도 누르지 않는다. (2026-12-01 주간 리뷰용)
// 돌려주는 것: 상품군별 광고 손익(30일), 채널×상품군 공헌이익(30일), 스토어 상품별 방문·구매·전환율 — CSV 세 개
(async () => {
  for (let i = 0; i < 20 && !document.querySelector('.mk-list .it'); i++) await new Promise((r) => setTimeout(r, 500));
  const t = (el) => (el ? el.textContent.replace(/\s+/g, ' ').trim() : '');
  const man = (s) => { // "78만" "-7,489원" "+17만" "2.47억" → 만 원 단위 숫자
    const m = String(s).replace(/,/g, '').match(/([+\-−]?)\s*([\d.]+)\s*(억|만|원)?/);
    if (!m) return '';
    const v = parseFloat(m[2]) * (m[3] === '억' ? 10000 : m[3] === '원' ? 0.0001 : 1) * (m[1] === '-' || m[1] === '−' ? -1 : 1);
    return Math.round(v * 10) / 10;
  };
  const q = (s) => (/[",\n]/.test(String(s)) ? `"${String(s).replace(/"/g, '""')}"` : String(s));
  const csv = (head, rows) => [head.join(','), ...rows.map((r) => r.map(q).join(','))].join('\n');
  const out = { 오류: [] };
  const basis = (document.body.textContent.replace(/\s+/g, ' ').match(/기준일 (\d{4}-\d{2}-\d{2}) · 만든 시각 ([\d-]+ [\d:]+)/) || []);
  out.기준일 = basis[1] || ''; out.만든시각 = basis[2] || '';

  // 1) 상품별 광고 뒤 남은 돈
  const adBox = [...document.querySelectorAll('.bsec')].find((b) => t(b.querySelector('h3')) === '상품별 광고 뒤 남은 돈');
  const ads = [...(adBox ? adBox.querySelectorAll('.mk-list .it') : [])].map((it) => {
    const s = t(it.querySelector('.small'));
    const g = (re) => (s.match(re) || [])[1] || '';
    return [t(it.querySelector('.nm')), man(g(/광고비 ([\d.,]+만)/)), g(/주문 (\d+)건/), g(/ROAS (\d+)%/), man(t(it.querySelector('.nn')))];
  });
  if (!ads.length) out.오류.push('상품별 광고 뒤 남은 돈 목록을 못 찾음');
  out.광고손익 = csv(['상품군', '광고비_만', '광고주문', 'ROAS', '광고뒤남은돈_만'], ads);

  // 2) 공헌이익 표 (머리: 채널 · 상품, 매출, 원가, 수수료, 광고비, 공헌이익, 이익률)
  const tables = [...document.querySelectorAll('table')];
  const find = (first) => tables.find((tb) => t(tb.querySelector('tr')).startsWith(first));
  const ci = find('채널 · 상품');
  const ciRows = [];
  if (ci) {
    let ch = '';
    for (const tr of [...ci.querySelectorAll('tr')].slice(1)) {
      const c = [...tr.children].map((x) => x.innerText.split('\n')[0].trim());
      if (!c[0]) continue;
      const m = c[0].match(/^(.+?) 수수료 [\d.]+%$/);
      if (m) { ch = m[1]; ciRows.push([ch, '(채널 합계)', man(c[1]), man(c[2]), man(c[3]), man(c[4]), c[5] === '-' ? '' : man(c[5]), c[6]]); continue; }
      ciRows.push([ch, c[0], man(c[1]), /원가표 없음/.test(c[2]) ? '' : man(c[2]), man(c[3]), man(c[4]), c[5] === '-' ? '' : man(c[5]), c[6]]);
    }
  } else out.오류.push('공헌이익 표를 못 찾음');
  out.공헌이익 = csv(['채널', '상품군', '매출_만', '원가_만', '수수료_만', '광고비_만', '공헌이익_만', '이익률'], ciRows);

  // 3) 스토어 상품별 방문·구매 (머리: 상품, 방문, 구매, 판매금액, 전환율)
  const fu = find('상품방문구매판매금액전환율') || tables.find((tb) => /^상품\s*방문\s*구매\s*판매금액\s*전환율/.test(t(tb.querySelector('tr'))));
  const fuRows = fu ? [...fu.querySelectorAll('tr')].slice(1).map((tr) => [...tr.children].map((x) => x.innerText.split('\n')[0].trim()))
    .filter((c) => c[0]).map((c) => [c[0], c[1].replace(/[^\d]/g, ''), c[2].replace(/[^\d]/g, ''), man(c[3]), c[4]]) : [];
  if (!fu) out.오류.push('스토어 상품별 방문·구매 표를 못 찾음');
  out.스토어전환 = csv(['상품군', '방문', '구매', '판매금액_만', '전환율'], fuRows);
  return JSON.stringify(out);
})();
