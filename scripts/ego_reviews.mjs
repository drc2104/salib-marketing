// 에고라이트(ego-browser)로 리뷰를 읽기만 한다. collect_reviews.py 가 맨 앞에 const CHANNEL = "..." 을 붙여 표준입력으로 넘긴다.
// 누르는 것은 기간 '1개월'·'검색'과, 다른 스토어가 선택돼 있을 때 '스토어 이동'(읽고 나서 원래 스토어로 되돌림) 뿐. 답글·전시 변경·로그인 입력은 하지 않는다.
const task = await createTaskSpace(`리뷰 수집 ${CHANNEL} ${Date.now()}`);
const page = task.page('p1');
const since = Date.now() - 30 * 86400e3;

// 판매자센터는 선택된 스토어가 브라우저 전체에 하나라서, 읽는 동안만 바꾼다. 실제로 선택된 이름을 돌려준다.
async function selectStore(name) {
  await page.goto('https://sell.smartstore.naver.com/#/home/dashboard', { timeout: 40000 });
  const current = async () => {
    await page.waitForFunction(() => /로그아웃\s+\S+\s+통합/.test(document.body?.innerText || ""), undefined, { timeout: 30000 });
    return page.evaluate(() => document.body.innerText.match(/로그아웃\s+(\S+)\s+통합/)[1]);
  };
  const before = await current();
  if (before !== name) {
    await page.waitForTimeout(1500);
    await page.evaluate(() => [...document.querySelectorAll('button[aria-label="닫기"]')].filter((b) => b.offsetHeight > 0).forEach((b) => b.click()));
    await page.waitForTimeout(500);
    await page.click('text="스토어 이동"', { label: '스토어 이동' });
    await page.waitForTimeout(1500);
    await page.click(`text="${name}"`, { label: `${name} 선택` });
    await page.waitForTimeout(3000);
    await page.reload();
    if (await current() !== name) throw new Error(`스토어를 ${name}(으)로 바꾸지 못함`);
  }
  return before;
}

async function smartstore(retried = false) {
  await page.goto('https://sell.smartstore.naver.com/#/review/search', { timeout: 40000 });
  await page.waitForFunction(() => /로그인하기|nid\.naver|accounts\.commerce\.naver\.com\/login|로그아웃[\s\S]*리뷰구분/.test(location.href + (document.body?.innerText || "")), undefined, { timeout: 40000 });
  const head = await page.evaluate(() => (document.body?.innerText || "").replace(/\s+/g, ' '));
  if (!head.includes('로그아웃')) return { 상태: '로그인 필요', 리뷰: [] };
  if (!/로그아웃 샐리브 /.test(head)) {
    if (retried) return { 상태: '다른 스토어가 선택됨(샐리브로 바꿔야 함)', 리뷰: [] };
    const before = await selectStore('샐리브');
    try { return await smartstore(true); } finally { await selectStore(before); }
  }
  await page.evaluate(() => {
    const open = XMLHttpRequest.prototype.open;
    XMLHttpRequest.prototype.open = function (m, u) {
      if (String(u).includes('/contents/reviews/search')) this.addEventListener('load', () => { window.__reviews = typeof this.response === 'string' ? JSON.parse(this.response) : this.response; });
      return open.apply(this, arguments);
    };
    const f = window.fetch;
    window.fetch = async (...a) => {
      const r = await f(...a);
      if (String(a[0]?.url ?? a[0]).includes('/contents/reviews/search')) window.__reviews = await r.clone().json();
      return r;
    };
  });
  await page.click("loc=role:button[name='1개월']", { label: '기간 1개월' });
  await page.click("loc=role:button[name='검색']", { label: '리뷰 검색' });
  await page.waitForFunction(() => window.__reviews, undefined, { timeout: 30000 });
  const d = await page.evaluate(() => ({
    total: window.__reviews.totalElements,
    rows: window.__reviews.contents.map((r) => ({ at: r.createDate, 상품: r.productName, 별점: r.reviewScore, 내용: r.reviewContent, 답글: r.hasComment ? 'Y' : 'N', 사진: r.reviewContentClassType === 'TEXT' ? 'N' : 'Y' })),
  }));
  if (d.rows.length < d.total) return { 상태: `일부만 읽음(${d.rows.length}/${d.total})`, 리뷰: [] };
  // 서버 시각은 UTC → 한국시간
  return { 상태: '정상', 총리뷰수: d.total, 리뷰: d.rows.map(({ at, ...r }) => ({ 작성일: new Date(Date.parse(at) + 9 * 3600e3).toISOString().slice(0, 16).replace('T', ' '), ...r })) };
}

async function ownMall() {
  const out = [];
  for (let n = 1; n <= 10; n++) {
    await page.goto(`https://salib.co.kr/board/product/list.html?board_no=4&page=${n}`, { timeout: 40000 });
    // 목록이 늦게 뜨면 0건으로 읽힌다(12-25). 끝까지 안 뜨면 아래에서 '게시판 모양이 바뀜'
    await page.waitForFunction(() => document.querySelector('li.board_no_4:not(.swiper-slide) .date'), undefined, { timeout: 20000 }).catch(() => {});
    const rows = await page.evaluate(() => [...document.querySelectorAll('li.board_no_4:not(.swiper-slide)')].map((li) => {
      const t = (s) => li.querySelector(s)?.textContent.trim() || '';
      return { 작성일: '20' + t('.date').replaceAll('.', '-'), 상품: t('.product_name'), 별점: li.querySelector('.gh_starbar')?.dataset.point || '', 내용: t('.contentView .fr-view') || t('.subtxt') || t('.subject a'), 답글: '', 사진: li.querySelector('.attach img') ? 'Y' : 'N' };
    }));
    if (!rows.length || rows.some((r) => !/^20\d\d-\d\d-\d\d/.test(r.작성일))) return { 상태: '게시판 모양이 바뀜', 리뷰: [] };
    const fresh = rows.filter((r) => Date.parse(r.작성일) >= since);
    out.push(...fresh);
    if (fresh.length < rows.length) break;
  }
  return { 상태: '정상', 총리뷰수: null, 리뷰: out };
}

try {
  const r = await { 스마트스토어: smartstore, 자사몰: ownMall }[CHANNEL]();
  console.log(`===REVIEWS_JSON===\n${JSON.stringify(r)}\n===END===`);
} finally {
  await task.finish({ keep: [] });
}
