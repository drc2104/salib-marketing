// 네이버 톡톡 상담 모으기 (2026-12-30) — 에고라이트(로그인된 톡톡 파트너센터)로 최근 30일 상담 목록 + 대화를 읽어 데이터/톡톡.json 에 저장.
//   ego-browser nodejs < scripts/talktalk_collect.js
// - 계정: '샐리브'(w4953z, 스마트스토어 연결). (주)디알컴퍼니 브랜드 샐리브(wyht1k5)는 브랜드커넥트용이라 고객 상담 없음.
// - 읽기만 한다. 대화는 /read 에 updateRead=false 로 받아 고객 화면에 '읽음'이 뜨지 않게 한다(상담을 화면에서 열면 읽음 처리됨).
// - 로그인이 풀려 있으면 ok:false 로 남기고 끝낸다(사람이 에고라이트에서 다시 로그인).
import { writeFileSync } from 'node:fs';

const OUT = 'C:/Users/herb4/salib-marketing/데이터/톡톡.json';
const ACCOUNT = '101743636', PARTNER = 'w4953z', DAYS = 30;
const task = await createTaskSpace('톡톡 수집');
const page = task.page('p1');
let result;
try {
  try { await page.goto(`https://partner.talk.naver.com/web/accounts/${ACCOUNT}/chat?state=all`); } catch (e) {}
  await new Promise((r) => setTimeout(r, 7000));
  const from = new Date(Date.now() - DAYS * 864e5).toISOString().slice(0, 10).replaceAll('-', '');
  result = await page.evaluate(async ({ PARTNER, from }) => {
    const w = document.querySelector('iframe')?.contentWindow;
    if (!w) return { ok: false, error: '상담 화면이 안 열림(로그인 필요?)' };
    const post = async (url, data) => {
      const fd = new w.FormData(); for (const [k, v] of Object.entries(data)) fd.append(k, v);
      const t = await (await w.fetch(url, { method: 'POST', credentials: 'include', body: fd })).text();
      try { return JSON.parse(t).htReturnValue; } catch { return null; }
    };
    const list = await post(`/chatapi/ct/partner/${PARTNER}/list`, { fromDate: from, order: 'lstDesc', filter: 'all' });
    if (!list) return { ok: false, error: '목록을 못 받음(로그인 필요?)' };
    const chats = [];
    for (const c of list.chatList || []) {
      const m = await post(`/ct/partner/${PARTNER}/chat/${c.chatUrl}/read`, { min: '', max: '', updateRead: 'false' });
      const msgs = (m?.messageList || []).map((x) => ({ who: x.sender === 'user' ? '고객' : '샐리브', at: x.date, text: x.textContent?.text || '' })).filter((x) => x.text);
      chats.push({ id: c.chatUrl, name: c.name, status: c.counselStatus, unread: c.count, last: c.date, msgs: msgs.slice(-12) });
    }
    // shortcut: 첫 쪽(10건 안팎)만 받는다. hasNextPage 가 true 면 쪽 넘김 방법을 찾아 붙일 것(12-30 기준 30일 8건).
    return { ok: true, at: new Date().toISOString(), more: !!list.hasNextPage, chats };
  }, { PARTNER, from });
} catch (e) {
  result = { ok: false, error: String(e.message || e).slice(0, 200) };
}
writeFileSync(OUT, JSON.stringify(result, null, 1), 'utf8');
console.log(result.ok ? `톡톡 ${result.chats.length}건${result.more ? ' (더 있음!)' : ''}` : `톡톡 실패: ${result.error}`);
await task.finish({ keep: [] });
