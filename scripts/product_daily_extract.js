// 실적센터(https://drc-siljeok.vercel.app 아무 화면)에서 javascript_tool 로 이 파일 내용을 그대로 실행한다. 읽기만 한다.
// 가장 최근 통합실적 엑셀(/data/report_1.xlsx)의 '상품원본' 시트를 브라우저 안에서 풀어
// 일자 × 채널 × 상품(상품군) 별 수량·매출 합계 CSV 를 돌려준다 → 데이터/상품_일별.csv 로 저장 (2026-12-01)
(async () => {
  const buf = new Uint8Array(await (await fetch('/data/report_1.xlsx', { cache: 'no-store' })).arrayBuffer());
  const dv = new DataView(buf.buffer);
  let eocd = buf.length - 22;
  while (eocd > 0 && dv.getUint32(eocd, true) !== 0x06054b50) eocd--;
  if (eocd <= 0) return JSON.stringify({ 오류: '엑셀(zip)을 읽지 못했습니다' });
  const files = {};
  let p = dv.getUint32(eocd + 16, true);
  for (let i = 0, n = dv.getUint16(eocd + 10, true); i < n; i++) {
    const nl = dv.getUint16(p + 28, true), el = dv.getUint16(p + 30, true), cl = dv.getUint16(p + 32, true);
    files[new TextDecoder().decode(buf.slice(p + 46, p + 46 + nl))] = { comp: dv.getUint16(p + 10, true), csize: dv.getUint32(p + 20, true), off: dv.getUint32(p + 42, true) };
    p += 46 + nl + el + cl;
  }
  const read = async (name) => {
    const f = files[name];
    if (!f) return '';
    const s = f.off + 30 + dv.getUint16(f.off + 26, true) + dv.getUint16(f.off + 28, true);
    const data = buf.slice(s, s + f.csize);
    if (f.comp === 0) return new TextDecoder().decode(data);
    return new Response(new Blob([data]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).text();
  };
  const unesc = (s) => s.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&amp;/g, '&');
  const strs = [...(await read('xl/sharedStrings.xml')).matchAll(/<si>([\s\S]*?)<\/si>/g)].map((m) => unesc([...m[1].matchAll(/<t[^>]*>([^<]*)<\/t>/g)].map((x) => x[1]).join('')));
  const wb = await read('xl/workbook.xml');
  const rels = await read('xl/_rels/workbook.xml.rels');
  const rid = (wb.match(/<sheet [^>]*name="상품원본"[^>]*r:id="([^"]+)"/) || [])[1];
  if (!rid) return JSON.stringify({ 오류: '상품원본 시트가 없습니다(엑셀 모양이 바뀜)' });
  const target = ([...rels.matchAll(/<Relationship [^>]*>/g)].map((m) => m[0]).find((r) => r.includes(`Id="${rid}"`)) || '').match(/Target="([^"]+)"/)[1];
  const xml = await read('xl/' + target.replace(/^\/?xl\//, ''));
  // 빈 칸은 xml 에 없으므로 r="C5" 의 열 글자로 자리를 잡는다
  const colIdx = (ref) => [...ref.replace(/\d+$/, '')].reduce((a, ch) => a * 26 + ch.charCodeAt(0) - 64, 0) - 1;
  const rows = [...xml.matchAll(/<row [^>]*>([\s\S]*?)<\/row>/g)].map((r) => {
    const out = [];
    for (const c of r[1].matchAll(/<c ([^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/g)) {
      const t = (c[1].match(/t="(\w+)"/) || [])[1];
      const v = ((c[2] || '').match(/<v>([^<]*)<\/v>/) || [])[1];
      const is = ((c[2] || '').match(/<t[^>]*>([^<]*)<\/t>/) || [])[1];
      out[colIdx((c[1].match(/r="([A-Z]+\d+)"/) || [, `${String.fromCharCode(65 + out.length)}1`])[1])] = t === 's' ? strs[+v] : unesc(v ?? is ?? '');
    }
    return Array.from(out, (x) => x ?? '');
  });
  const head = rows[0];
  const col = (k) => head.indexOf(k);
  const need = ['일자', '채널', '상품', '수량', '매출'];
  if (need.some((k) => col(k) < 0)) return JSON.stringify({ 오류: `상품원본 머리줄이 바뀜: ${head.join(',')}` });
  const iso = (v) => (/^\d+(\.\d+)?$/.test(v) ? new Date(Date.UTC(1899, 11, 30) + Math.round(+v) * 864e5).toISOString().slice(0, 10) : String(v).slice(0, 10));
  const agg = new Map();
  for (const r of rows.slice(1)) {
    const d = iso(r[col('일자')]);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(d)) continue;
    const k = [d, r[col('채널')], r[col('상품')]].join('\t');
    const a = agg.get(k) || [0, 0];
    a[0] += Number(r[col('수량')]) || 0; a[1] += Number(r[col('매출')]) || 0;
    agg.set(k, a);
  }
  const q = (s) => (/[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s);
  const lines = [...agg].sort(([a], [b]) => a.localeCompare(b)).map(([k, [n, w]]) => [...k.split('\t').map(q), n, Math.round(w)].join(','));
  const dates = lines.map((l) => l.slice(0, 10));
  return JSON.stringify({ 원본줄: rows.length - 1, 첫날: dates[0], 마지막날: dates[dates.length - 1], csv: ['일자,채널,상품,수량,매출', ...lines].join('\n') });
})();
