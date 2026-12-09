// 샐리브 마케팅 탭 자료 통로 (Vercel 함수, 실적센터 사이트의 /api/salib).
// 읽기: GET ?f=<이름>  → 깃허브 drc2104/salib-marketing 의 CSV·저장 파일을 그대로 돌려준다.
// 쓰기: POST {c, id, op: "set"|"update", data} → 실적센터탭/store/<c>.json 의 한 칸을 바꿔 깃허브에 커밋한다.
// 필요한 환경 변수: SALIB_GH_TOKEN (이 저장소 하나만 Contents 읽기·쓰기 권한인 깃허브 토큰)
// 로그인 확인은 실적센터 문지기(middleware)가 /api/salib 앞에서 한다. 문지기가 이 주소를 막지 않으면 공개되므로 반드시 확인.
const MAP = require('./salib-files.json');

const REPO = process.env.SALIB_GH_REPO || 'drc2104/salib-marketing';
const BRANCH = process.env.SALIB_GH_BRANCH || 'main';
const ID_RE = /^[\w.\-가-힣]{1,80}$/;

function gh(path, init = {}) {
  const url = `https://api.github.com/repos/${REPO}/contents/${path.split('/').map(encodeURIComponent).join('/')}`;
  return fetch(init.method ? url : `${url}?ref=${BRANCH}`, {
    ...init,
    headers: {
      Authorization: `Bearer ${process.env.SALIB_GH_TOKEN}`,
      Accept: 'application/vnd.github+json',
      'User-Agent': 'salib-tab',
      ...(init.headers || {}),
    },
  });
}

async function readFile(path) {
  const r = await gh(path);
  if (r.status === 404) return { text: null, sha: null };
  if (!r.ok) throw new Error(`github ${r.status}`);
  const j = await r.json();
  return { text: Buffer.from(j.content, 'base64').toString('utf8'), sha: j.sha };
}

module.exports = async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  if (!process.env.SALIB_GH_TOKEN) return res.status(500).json({ error: 'SALIB_GH_TOKEN 없음' });
  try {
    if (req.method === 'GET') {
      const f = String(req.query.f || '');
      const path = MAP.files[f] || (MAP.store.includes(f) ? `${MAP.storeDir}/${f}.json` : null);
      if (!path) return res.status(400).json({ error: '모르는 자료' });
      const { text } = await readFile(path);
      if (text === null) return res.status(404).json({ error: '파일 없음' });
      res.setHeader('Content-Type', MAP.files[f] ? 'text/csv; charset=utf-8' : 'application/json; charset=utf-8');
      return res.status(200).send(text);
    }
    if (req.method === 'POST') {
      const { c, id, op, data } = req.body || {};
      if (!MAP.store.includes(c) || !ID_RE.test(String(id || '')) || !['set', 'update'].includes(op)
        || !data || typeof data !== 'object' || Array.isArray(data) || JSON.stringify(data).length > 20000) {
        return res.status(400).json({ error: '잘못된 요청' });
      }
      const path = `${MAP.storeDir}/${c}.json`;
      // 웹 화면과 매일 자동 작업이 같은 파일을 고칠 수 있어, 커밋이 엇갈리면(409) 다시 읽고 최대 3번 시도한다
      for (let i = 0; i < 3; i++) {
        const { text, sha } = await readFile(path);
        const all = text ? JSON.parse(text) : {};
        all[id] = op === 'update' ? { ...(all[id] || {}), ...data } : data;
        const body = JSON.stringify(all, null, 1) + '\n';
        const w = await gh(path, {
          method: 'PUT',
          body: JSON.stringify({ message: `실적센터 탭 입력: ${c}/${id}`, content: Buffer.from(body, 'utf8').toString('base64'), sha: sha || undefined, branch: BRANCH }),
        });
        if (w.ok) return res.status(200).json({ ok: true, row: { id, ...all[id] } });
        if (w.status !== 409 && w.status !== 422) throw new Error(`github ${w.status}`);
      }
      return res.status(409).json({ error: '동시에 저장이 겹쳤습니다. 다시 눌러 주세요.' });
    }
    res.setHeader('Allow', 'GET, POST');
    return res.status(405).end();
  } catch (e) {
    return res.status(502).json({ error: String(e.message || e) });
  }
};
