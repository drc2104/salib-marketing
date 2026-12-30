// 엔진 자체 시험: node test.js  (응답은 시험용 가짜 선택값 — 리뷰로 쓰지 않는다)
const E = require('./engine.js');
const assert = require('assert');

// 1) 배정: 공통 4 + 추가 3~5 + 마지막 1, 최대 10개
for (const p of Object.keys(E.PRODUCTS)) for (let i = 0; i < 20; i++) {
  const cfg = E.plan(p, p + i);
  const ans = { q1: [i % 2 ? '본인' : '어머니'], q2: ['장시간 외출할 때'], q3: ['산책'], q19: ['패드 부분이 도톰함'] };
  const seq = E.sequence(cfg, ans);
  assert(seq.length >= 8 && seq.length <= 10, p + ' 질문 수 ' + seq.length);
  assert.equal(seq[seq.length - 1], 'q18');
  if (ans.q1[0] !== '본인') assert(seq.includes('q15'), '가족이면 반응 질문');
  else assert(!seq.includes('q15'), '본인이면 반응 질문 없음');
  const i14 = seq.indexOf('q14'); if (i14 >= 0) assert(seq.indexOf('q13') >= 0 && seq.indexOf('q13') < i14, '비교는 기존제품 뒤');
}
// 2) 조건: 착용 전이면 착용 경험 질문 제외, 처음 사용이면 비교 제외
{
  const cfg = { i: 't', p: '감쪽안심', x: ['q9', 'q13', 'q14', 'q6', 'q12', 'q7', 'q11', 'q8'], n: 6 };
  const seq = E.sequence(cfg, { q1: ['본인'], q2: ['처음 사용해 보는 제품'], q3: ['아직 착용 전'], q19: ['특별히 없음'] });
  for (const q of ['q5', 'q6', 'q9', 'q10', 'q12', 'q14']) assert(!seq.includes(q), '착용 전인데 ' + q);
  const seq2 = E.sequence(cfg, { q1: ['본인'], q2: ['운동할 때'], q3: ['헬스'], q19: ['생각보다 가벼움'], q13: ['처음 사용하는 제품'] });
  assert(!seq2.includes('q14'), '처음 사용인데 비교 질문');
}
// 3) 반대·단독 선택지
assert.deepEqual(E.toggle('q6', ['허리 조임이 적음'], '허리 조임이 느껴짐'), ['허리 조임이 느껴짐']);
assert.deepEqual(E.toggle('q6', ['허리 조임이 적음', '움직이기 편함'], '보통'), ['보통']);
assert.deepEqual(E.toggle('q6', ['보통'], '움직이기 편함'), ['움직이기 편함']);
assert.deepEqual(E.toggle('q18', ['착용감', '소재'], '가격'), ['착용감', '소재'], '최대 2개');
// 4) 조건부 선택지: 흡수 경험 없으면 비교에서 흡수 항목 숨김
assert(!E.options('q14', { p: '감쪽안심' }, { q9: ['아직 흡수 상황을 경험하지 않음'] }).some(o => o.t === '흡수력이 더 만족스러움'));
assert(!E.options('q6', { p: '감쪽안심' }, {}).some(o => o.only), '나이트 전용 선택지가 다른 제품에');

// 5) 초안: 고르지 않은 선택지 문장이 섞이지 않는다 / 부정 응답은 남는다 / 협찬 표시
const sample = [
  { i: 'T-1', p: '감쪽안심', a: { q1: ['본인'], q2: ['기침이나 재채기할 때', '일회용 패드의 불편함'], q3: ['출퇴근', '사무실 근무'], q6: ['일반 속옷과 비슷함', '허리 조임이 느껴짐'], q9: ['겉옷에 묻어나지 않았음'], q12: ['세탁망을 사용함', '건조에 시간이 걸림'], q13: ['일회용 요실금 패드'], q14: ['더 얇음', '가격 부담이 더 큼'], q18: ['착용감', '두께'] } },
  { i: 'T-2', p: '방탄팬티', a: { q1: ['아버지'], q2: ['장시간 외출할 때'], q3: ['운전', '장거리 이동', '골프'], q15: ['편하다고 함', '사이즈가 아쉽다고 함'], q10: ['이전보다 냄새가 덜 신경 쓰임'], q5: ['5~8시간'], q8: ['평소보다 조금 작음'], q17: ['조금 더 사용해 보고 결정'], q18: ['냄새 관리'] } },
  { i: 'T-3', p: '모달심리스', a: { q1: ['어머니'], q2: ['만일의 상황에 대비'], q3: ['아직 착용 전'], q7: ['부드러움', '생각보다 얇음', '매끄러움'], q11: ['일반 속옷처럼 보임', '색상 선택지가 아쉬움'], q8: ['잘 모르겠음'], q16: ['다소 비싸지만 만족'], q18: ['아직 판단하기 어려움'] } },
  { i: 'T-4', p: '안심퀸', a: { q1: ['배우자'], q2: ['특별한 계기 없음'], q3: ['장보기'], q15: ['아직 반응을 듣지 못함'], q9: ['샘이 발생했음'], q18: ['특별히 없음'] } },
];
const allSent = new Map(); // 문장 → 질문:선택지
for (const q of E.Q) for (const o of q.opts) for (const s of [o.s, o.f]) if (s && s.length > 8) allSent.set(s.replace(/\{[^}]+\}/g, ''), q.id + ':' + o.t);
const drafts = sample.map(resp => {
  const d = E.draft(resp, { withCons: true }), plain = E.draft(resp);
  if (E.consOf(resp).length) assert(!/꼽자면|아쉬운 점이라면/.test(plain), '기본 초안엔 아쉬운 점 없음');
  assert(!/협찬 표시/.test(d), '협찬 표시 줄 없음');
  for (const [s, key] of allSent) { // 고르지 않은 선택지의 문장이 통째로 들어갔는지
    const [q, t] = key.split(/:(.*)/);
    if (d.includes(s) && !(resp.a[q] || []).includes(t) && !E.Q.some(x => x.opts.some(o => (resp.a[x.id] || []).includes(o.t) && [o.s, o.f].some(v => v && v.replace(/\{[^}]+\}/g, '') === s))))
      assert.fail(`고르지 않은 내용 섞임: ${key}\n${d}`);
  }
  for (const [q, v] of Object.entries(resp.a)) for (const t of v) {
    const o = E.QM[q].opts.find(x => x.t === t);
    if (o.neg) { const s = (resp.a.q1[0] === '본인' ? o.s : o.f).replace(/\{[^}]+\}/g, ''); assert(d.includes(s.replace(/^\s+/, '').slice(0, 8)), `부정 응답 빠짐: ${q}:${t}\n${d}`); }
  }
  assert(!/\[ *\]|undefined|null|\{w/.test(d), '빈칸·치환 누락: ' + d);
  return d;
});
// 6) 같은 응답이라도 관리번호가 다르면 다른 글, 응답 중복 검사
const twin = { ...sample[0], i: 'T-9' };
assert(E.sim(E.draft(sample[0]), E.draft(twin)) < 1, '관리번호마다 표현이 달라야 함');
assert.equal(E.answerSim(sample[0], twin), 1);
assert(E.answerSim(sample[0], sample[1]) < 0.2);
// 7) 링크 인코딩
const c = E.plan('나이트', 'N-1'); assert.deepEqual(E.decode(E.encode(c)), c);

assert(!E.options('q1', { p: '방탄팬티' }, {}).some(o => o.t === '어머니'), '남성 제품에 어머니');
assert(E.options('q1', { p: '안심퀸' }, {}).some(o => o.t === '어머니'));
// 8) 무작위 응답: 끝까지 답하고, 반대 선택지 동시 선택 없음, 초안 생성 가능
for (const p of Object.keys(E.PRODUCTS)) for (let i = 0; i < 30; i++) {
  const cfg = E.plan(p, 'R' + i), a = E.randomAnswers(cfg, 'R' + i), seq = E.sequence(cfg, a);
  assert(seq.every(q => a[q]), p + ' 빠진 답 ' + seq.filter(q => !a[q]));
  for (const [q, v] of Object.entries(a)) for (const t of v) { const o = E.QM[q].opts.find(x => x.t === t); assert(!o.no || !v.includes(o.no), '반대 선택지 동시: ' + t); if (o.ex) assert.equal(v.length, 1); }
  assert(E.draft({ i: 'R' + i, p, a }).length > 30);
}
// 9) 다양성: 같은 제품 무작위 응답 20개 → 줄바꿈·이모티콘·어미·특수 습관이 사람마다 다르고, 이웃 초안끼리 덜 비슷하게
const EMOJI_RE = /\p{Extended_Pictographic}/gu, TICS = ['~', '^^', 'ㅎㅎ', 'ㅋㅋ', '!!', '♡', ':)', 'ㅠㅠ', '..'];
const endOf = t => { const c = {}; for (const m of t.replace(/#\S+/g, '').matchAll(/(니다|네요|더라구요|요|다|[음함임됨])(?=[.\s~!^ㅎㅋㅠ♡:)]|$)/gmu)) { const k = /[음함임됨]/.test(m[1]) ? '음' : m[1]; c[k] = (c[k] || 0) + 1; }
  return Object.entries(c).sort((a, b) => b[1] - a[1])[0]?.[0] || '?'; };
for (const p of Object.keys(E.PRODUCTS)) {
  const list = Array.from({ length: 20 }, (_, i) => ({ i: 'V' + String(i).padStart(2, '0'), p, a: E.randomAnswers(E.plan(p, 'V' + i), 'V' + i) }));
  const all = E.draftAll(list), T = Object.keys(all).sort().map(k => all[k].text);
  assert.deepEqual(E.draftAll(list), all, '같은 응답이면 같은 초안');
  const line = new Set(), emo = new Set(), end = new Set(), tic = new Set();
  for (const t of T) {
    assert(!/\s$/.test(t), '끝에 빈 줄·공백 없음');
    const n = t.split('\n').length; line.add((/\n\n/.test(t) ? '문단' : '붙임') + (n <= 3 ? '짧음' : n <= 9 ? '중간' : '김'));
    const e = (t.match(EMOJI_RE) || []).length; emo.add(e === 0 ? 0 : e === 1 ? 1 : 2);
    end.add(endOf(t));
    const h = TICS.filter(x => new RegExp(x.replace(/[.^)]/g, '\\$&') + '(?=\\s|$| ?\\p{Extended_Pictographic})', 'u').test(t)); // 문장 끝에 붙은 것만 (1~3시간 같은 내용은 빼고)
    tic.add(h.join() || '없음');
    assert(h.length <= 2, '특수 습관은 한 초안에 2종까지: ' + h + '\n' + t);
  }
  assert(line.size >= 3 && emo.size >= 3 && end.size >= 3 && tic.size >= 3, p + ' 다양성 부족 ' + JSON.stringify([[...line], [...emo], [...end], [...tic]]));
  const sims = T.slice(1).map((t, i) => E.sim(T[i], t));
  assert(Math.max(...sims) < 0.35, p + ' 이웃 초안이 너무 비슷함 ' + Math.max(...sims));
  if (process.argv.includes('-v')) console.log(p, '줄', line.size, '이모티콘', emo.size, '어미', [...end].join('/'), '습관', tic.size, '이웃 유사도 평균', (sims.reduce((a, b) => a + b) / sims.length).toFixed(3), '최대', Math.max(...sims).toFixed(3));
}
// 예전에 저장된 성향(emo에 특수문자)도 그대로 받아 준다
{ const old = { tone: '해요', layout: '문단', mark: '', vocab: '', emo: '^^', title: '그냥', close: '없음', join: 0, dot: '마침표' };
  const t = E.draft(sample[0], { prof: old }); assert(t.includes('^^') && !/undefined/.test(t)); }
if (process.argv.includes('-v')) drafts.forEach((d, i) => console.log(`\n── ${sample[i].i} ${sample[i].p}\n${d}`));
console.log('test ok');
