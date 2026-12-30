// 체험단 객관식 설문 → 리뷰 초안 엔진. 설문 화면·관리자 화면·cli.js가 같이 쓴다.
// 원칙: 선택한 답만 사실로 쓴다. 선택지에 없는 경험은 문장에 넣지 않는다.
(function (root) {
  // 제품 사양: 기반/제품.md (2026-12-21). focus = 먼저 묻는 질문
  const PRODUCTS = {
    모달심리스: { code: 'md', name: '모달 심리스 언제나 안심 OK', short: '모달 심리스', g: 'f', focus: ['q7', 'q6', 'q11', 'q8'] },
    감쪽안심: { code: 'gj', name: '감쪽 안심팬티', short: '감쪽 안심팬티', g: 'f', focus: ['q9', 'q12', 'q13', 'q14', 'q6'] },
    방탄팬티: { code: 'bt', name: '방탄팬티 데오', short: '방탄팬티', g: 'm', focus: ['q10', 'q9', 'q6', 'q5'] },
    안심퀸: { code: 'aq', name: '안심퀸 프리미엄', short: '안심퀸', g: 'f', focus: ['q9', 'q5', 'q6', 'q8'] },
    프리미엄데오: { code: 'pd', name: '프리미엄 데오', short: '프리미엄 데오', g: 'f', focus: ['q10', 'q5', 'q9', 'q7'] },
    나이트: { code: 'nt', name: '프리미엄 데오 나이트', short: '나이트', g: 'f', focus: ['q6', 'q9', 'q5', 'q12'] },
  };
  // 자사 리뷰 분석(분석_자사리뷰.md)에서 빠졌던 정보 → 우선 배정
  const LACKING = ['q9', 'q10', 'q8', 'q12', 'q11', 'q14', 'q5'];
  const COMMON = ['q1', 'q2', 'q3', 'q19']; // q19 받아 본 첫인상: 쿠팡 정성 리뷰의 "받아 보니 ~" 부분
  const LAST = 'q18';
  const EXTRA_POOL = ['q4', 'q5', 'q6', 'q7', 'q8', 'q9', 'q10', 'q11', 'q12', 'q13', 'q14', 'q15', 'q16', 'q17'];

  // 선택지: t 화면 문구, s 본인 문장, f 가족 문장({w가} 등 치환), c 이어 쓰기형, ex 단독 선택,
  // neg 부정(초안에서 빼지 않음), no 반대 선택지(같이 못 고름), only 해당 제품만, req 앞 응답 조건
  const O = (t, s, f, o = {}) => Object.assign({ t, s, f }, o);
  const Q = [
    { id: 'q1', title: '실제로 입은 분은 누구인가요?', m: 0, opts: [
      O('본인'), O('어머니'), O('아버지'), O('배우자'), O('할머니'), O('할아버지'), O('기타 가족')] },
    { id: 'q2', title: '어떤 계기로 써 보게 되셨나요?', m: 1, max: 3, opts: [
      O('일상생활 중 불편함', '평소 생활하다가 신경 쓰이는 순간이 종종 있었어요.', '{w가} 평소에 조금씩 불편해하셨어요.'),
      O('기침이나 재채기할 때', '기침이나 재채기할 때 한 번씩 신경이 쓰였어요.', '{w가} 기침하실 때 신경 쓰인다고 하셨거든요.'),
      O('운동할 때', '운동할 때 마음 편하게 움직이고 싶었어요.', '{w가} 운동하실 때 신경 쓰인다고 하셨어요.'),
      O('장시간 외출할 때', '오래 밖에 있는 날이 제일 걱정이었어요.', '{w가} 오래 외출하시는 날을 걱정하셨어요.'),
      O('여행을 앞두고', '여행 가기 전에 하나 챙겨 두고 싶었어요.', '{w} 여행 가시기 전에 챙겨 드리고 싶었어요.'),
      O('취침 중 불편함', '자는 동안 불편한 게 고민이었어요.', '{w가} 주무실 때 불편해하셨어요.'),
      O('기존 제품 교체', '쓰던 제품을 바꿔 보고 싶었어요.', '{w가} 쓰시던 제품을 바꿔 드리고 싶었어요.'),
      O('일반 속옷의 불편함', '일반 속옷만으로는 불안할 때가 있었어요.', '{w가} 일반 속옷만으로는 불안해하셨어요.'),
      O('일회용 패드의 불편함', '일회용 패드가 번거롭고 답답했어요.', '{w가} 일회용 패드를 답답해하셨어요.'),
      O('가족을 위한 제품 탐색', '가족이 쓸 만한 걸 찾다가 알게 됐어요.', '{w께} 맞는 제품을 찾던 중이었어요.'),
      O('기존 제품보다 얇은 제품을 찾다가', '쓰던 것보다 얇은 걸 찾고 있었어요.', '{w가} 좀 더 얇은 걸 원하셨어요.'),
      O('냄새에 대한 고민', '냄새가 은근히 신경 쓰였어요.', '{w가} 냄새를 신경 쓰셨어요.'),
      O('만일의 상황에 대비', '혹시 모를 때를 대비해서 하나 있으면 좋겠다 싶었어요.', '혹시 모를 때를 대비해서 하나 있으면 좋겠다 싶었어요.'),
      O('기존 제품 추가 구매', '원래 쓰던 거라 더 필요했어요.', '{w가} 쓰시던 거라 더 챙겨 드렸어요.'),
      O('처음 사용해 보는 제품', '이런 제품은 처음이었어요.', '{w가} 이런 제품은 처음이세요.'),
      O('특별한 계기 없음', '', '', { ex: 1 })] },
    { id: 'q3', title: '주로 언제 입으셨나요?', m: 1, max: 4, opts: [
      '출퇴근', '사무실 근무', '장시간 앉아 있을 때', '장시간 서 있을 때', '운전', '대중교통 이용', '산책', '등산', '골프',
      '가벼운 운동', '헬스', '장보기', '집안일', '병원 방문', '국내 여행', '해외 여행', '장거리 이동', '친구 및 지인 모임',
      '가족 행사', '취침', '실내 일상생활', '야외 활동'].map(t => O(t)).concat([O('아직 착용 전', '', '', { ex: 1 })]) },
    { id: 'q4', title: '얼마나 써 보셨나요?', m: 0, opts: [
      O('처음 착용', '이제 막 처음 입어 봤어요.', '{w가} 이제 막 처음 입어 보셨어요.'),
      O('2~3일', '2~3일 입어 봤어요.', '{w가} 2~3일 입어 보셨어요.'),
      O('일주일 이내', '일주일 정도 입었어요.', '{w가} 일주일쯤 입으셨어요.'),
      O('2주 정도', '2주 정도 입었어요.', '{w가} 2주 정도 입으셨어요.'),
      O('한 달 정도', '한 달쯤 입었어요.', '{w가} 한 달쯤 입으셨어요.'),
      O('한 달 이상', '한 달 넘게 입고 있어요.', '{w가} 한 달 넘게 입고 계세요.'),
      O('이전부터 계속 사용', '전부터 계속 입던 제품이에요.', '{w가} 전부터 계속 입으시던 거예요.'),
      O('아직 사용 전', '', '', { ex: 1 })] },
    { id: 'q5', title: '하루에 몇 시간 정도 입으셨나요?', m: 0, opts: [
      O('1시간 미만', '하루 한 시간이 안 되게 입었어요.', '하루 한 시간 안쪽으로 입으셨어요.'),
      O('1~3시간', '하루 1~3시간 정도 입었어요.', '하루 1~3시간 정도 입으셨어요.'),
      O('3~5시간', '하루 3~5시간씩 입었어요.', '하루 3~5시간씩 입으셨어요.'),
      O('5~8시간', '하루 대여섯 시간 넘게 입고 지냈어요.', '하루 대여섯 시간 넘게 입고 계셨어요.'),
      O('8시간 이상', '아침에 입으면 저녁까지 거의 하루 종일 입었어요.', '아침부터 저녁까지 거의 하루 종일 입으셨어요.'),
      O('취침 시간 동안', '잘 때 입었어요.', '주무실 때 입으셨어요.'),
      O('일정하지 않음', '입는 시간은 그날그날 달랐어요.', '입는 시간은 그날그날 다르셨어요.'),
      O('잘 모르겠음', '', '')] },
    { id: 'q6', title: '입었을 때 느낌은 어땠나요?', m: 1, max: 3, opts: [
      O('일반 속옷과 비슷함', '입었을 때 그냥 일반 속옷 입은 느낌이었어요.', '일반 속옷이랑 별 차이 없대요.'),
      O('몸에 부드럽게 밀착됨', '몸에 부드럽게 붙는 느낌이에요.', '몸에 부드럽게 붙는대요.'),
      O('허리 조임이 적음', '허리가 조이지 않아서 편했어요.', '허리가 안 조여서 편하대요.', { no: '허리 조임이 느껴짐' }),
      O('허리 조임이 느껴짐', '허리는 조금 조이는 느낌이 있었어요.', '허리는 좀 조인다고 하세요.', { neg: 1, no: '허리 조임이 적음' }),
      O('허벅지 조임이 적음', '허벅지 쪽이 안 조여서 좋았어요.', '허벅지가 안 조인대요.', { no: '허벅지 조임이 느껴짐' }),
      O('허벅지 조임이 느껴짐', '허벅지 쪽은 살짝 조였어요.', '허벅지 쪽이 좀 조인다고 하세요.', { neg: 1, no: '허벅지 조임이 적음' }),
      O('말려 올라가지 않음', '움직여도 말려 올라가지 않았어요.', '입고 움직여도 안 말려 올라간대요.', { no: '말려 올라가는 편' }),
      O('말려 올라가는 편', '입다 보면 조금씩 말려 올라가더라고요.', '입다 보면 좀 말려 올라간다고 하세요.', { neg: 1, no: '말려 올라가지 않음' }),
      O('움직이기 편함', '움직일 때 걸리는 게 없었어요.', '움직이기 편하대요.'),
      O('앉아 있을 때 편함', '오래 앉아 있어도 불편하지 않았어요.', '앉아 계실 때 편하대요.'),
      O('장시간 착용해도 편함', '오래 입고 있어도 편했어요.', '오래 입고 계셔도 편하대요.'),
      O('패드 부분이 신경 쓰이지 않음', '패드 부분이 따로 느껴지지 않았어요.', '패드 부분이 신경 안 쓰인대요.', { no: '패드 부분의 이물감이 있음' }),
      O('패드 부분의 이물감이 있음', '패드 부분은 입었을 때 조금 느껴졌어요.', '패드 부분이 좀 느껴진다고 하세요.', { neg: 1, no: '패드 부분이 신경 쓰이지 않음' }),
      O('답답한 느낌이 있음', '조금 답답한 느낌은 있었어요.', '좀 답답하다고 하세요.', { neg: 1 }),
      O('자는 동안 뒤척여도 편함', '자면서 뒤척여도 불편하지 않았어요.', '주무시면서 뒤척여도 편하대요.', { only: ['나이트'] }),
      O('아침까지 자리를 잘 잡고 있음', '아침에 일어나도 자리가 그대로였어요.', '아침에도 자리가 그대로래요.', { only: ['나이트'] }),
      O('보통', '착용감은 무난했어요.', '착용감은 무난하대요.', { ex: 1 }),
      O('아직 판단하기 어려움', '착용감은 좀 더 입어 봐야 알 것 같아요.', '착용감은 좀 더 입어 보셔야 알겠대요.', { ex: 1 })] },
    { id: 'q7', title: '소재와 촉감은 어떤가요?', m: 1, max: 3, list: 1, opts: [
      O('부드러움', '부드러워요', '부드럽대요', { c: '부드럽고' }),
      O('매끄러움', '매끄러워요', '매끄럽대요', { c: '매끄럽고' }),
      O('탄탄함', '탄탄해요', '탄탄하대요', { c: '탄탄하고' }),
      O('신축성이 좋음', '잘 늘어나요', '잘 늘어난대요', { c: '잘 늘어나고' }),
      O('가벼움', '가벼워요', '가볍대요', { c: '가볍고' }),
      O('피부에 닿는 느낌이 편함', '피부에 닿는 느낌이 편해요', '피부에 닿는 느낌이 편하대요', { c: '피부에 닿는 느낌이 편하고' }),
      O('통기성이 좋게 느껴짐', '바람이 잘 통하는 느낌이에요', '바람이 잘 통하는 것 같대요', { c: '바람이 잘 통하는 느낌이고' }),
      O('두께가 적당함', '두께가 적당해요', '두께가 적당하대요', { c: '두께도 적당하고', no: '생각보다 두꺼움' }),
      O('생각보다 얇음', '생각보다 얇아요', '생각보다 얇대요', { c: '생각보다 얇고', no: '생각보다 두꺼움' }),
      O('생각보다 두꺼움', '생각보다는 두꺼웠어요', '생각보다 두껍대요', { c: '생각보다 두껍고', neg: 1, no: '생각보다 얇음' }),
      O('다소 더움', '입고 있으면 조금 더웠어요', '조금 덥다고 하세요', { c: '조금 덥고', neg: 1 }),
      O('다소 거침', '촉감이 조금 거칠었어요', '좀 거칠다고 하세요', { c: '조금 거칠고', neg: 1 }),
      O('보통', '무난해요', '무난하대요', { ex: 1 }),
      O('잘 모르겠음', '', '', { ex: 1 })] },
    { id: 'q8', title: '사이즈는 어땠나요?', m: 0, opts: [
      O('평소 사이즈와 비슷함', '사이즈는 평소 입던 대로 고르면 맞았어요.', '사이즈는 평소 입으시던 대로 맞았어요.'),
      O('평소보다 조금 작음', '사이즈가 평소보다 조금 작게 나온 편이에요.', '평소보다 조금 작게 맞는대요.', { neg: 1 }),
      O('평소보다 많이 작음', '평소 사이즈로는 많이 작았어요.', '평소 사이즈로는 많이 작대요.', { neg: 1 }),
      O('평소보다 조금 큼', '평소보다 살짝 크게 느껴졌어요.', '평소보다 살짝 크대요.', { neg: 1 }),
      O('평소보다 많이 큼', '평소 사이즈인데도 많이 컸어요.', '평소 사이즈인데 많이 크대요.', { neg: 1 }),
      O('한 치수 크게 선택해서 잘 맞음', '한 치수 크게 골랐더니 딱 맞았어요.', '한 치수 크게 골라 드렸더니 잘 맞으세요.'),
      O('한 치수 작게 선택해서 잘 맞음', '한 치수 작게 골랐는데 잘 맞았어요.', '한 치수 작게 골라 드렸는데 잘 맞으세요.'),
      O('허리 부분이 여유로움', '허리 쪽은 여유가 있었어요.', '허리 쪽이 여유 있대요.'),
      O('엉덩이 부분이 여유로움', '엉덩이 쪽이 넉넉했어요.', '엉덩이 쪽이 넉넉하대요.'),
      O('몸에 딱 맞는 편', '몸에 딱 맞게 붙는 편이에요.', '몸에 딱 맞대요.'),
      O('잘 모르겠음', '', '')] },
    { id: 'q9', title: '흡수와 관련해 겪은 일이 있나요?', m: 0, opts: [
      O('소량의 실수를 경험했고 만족함', '조금 샌 적이 한 번 있었는데 티 안 나고 괜찮았어요.', '조금 실수하신 적이 있었는데 괜찮았대요.'),
      O('예상보다 흡수가 잘됐음', '생각했던 것보다 흡수가 잘됐어요.', '생각보다 흡수가 잘된대요.'),
      O('흡수 후 비교적 쾌적했음', '흡수되고 나서도 비교적 뽀송했어요.', '흡수되고 나서도 뽀송한 편이래요.'),
      O('겉옷에 묻어나지 않았음', '겉옷까지 묻어나진 않았어요.', '겉옷에 묻어나지 않았대요.'),
      O('흡수 후 축축함이 느껴짐', '흡수되고 나서는 축축한 느낌이 좀 있었어요.', '흡수된 뒤에는 좀 축축하대요.', { neg: 1 }),
      O('흡수량이 다소 부족했음', '양이 많을 땐 흡수가 조금 부족했어요.', '양이 많을 땐 조금 부족하대요.', { neg: 1 }),
      O('샘이 발생했음', '한 번은 새는 일이 있었어요.', '한 번은 샌 적이 있으셨어요.', { neg: 1 }),
      O('아직 흡수 상황을 경험하지 않음', '흡수가 필요한 상황은 아직 없었어요.', '아직 흡수가 필요한 일은 없으셨대요.', { ex: 1 }),
      O('판단하기 어려움', '', '', { ex: 1 })] },
    { id: 'q10', title: '냄새는 어땠나요?', m: 0, opts: [
      O('이전보다 냄새가 덜 신경 쓰임', '예전보다 냄새가 덜 신경 쓰였어요.', '예전보다 냄새가 덜 신경 쓰인대요.'),
      O('장시간 착용 후에도 만족함', '오래 입고 있어도 냄새 걱정은 크게 없었어요.', '오래 입으셔도 냄새는 괜찮대요.'),
      O('기존 제품과 비슷함', '냄새는 전에 쓰던 거랑 비슷했어요.', '냄새는 전에 쓰시던 거랑 비슷하대요.'),
      O('냄새가 다소 신경 쓰임', '냄새는 조금 신경 쓰였어요.', '냄새는 조금 신경 쓰이신대요.', { neg: 1 }),
      O('차이를 느끼지 못함', '냄새는 특별한 차이를 못 느꼈어요.', '냄새는 차이를 잘 모르시겠대요.'),
      O('해당 상황을 경험하지 않음', '', '', { ex: 1 }),
      O('잘 모르겠음', '', '', { ex: 1 })] },
    { id: 'q11', title: '디자인과 겉모습은요?', m: 1, max: 3, opts: [
      O('일반 속옷처럼 보임', '겉보기엔 그냥 일반 속옷이에요.', '보기엔 일반 속옷 같대요.', { no: '패드 부분이 눈에 띔' }),
      O('기능성 속옷처럼 보이지 않음', '요실금 속옷이라는 티가 안 나요.', '기능성 속옷 같지 않아서 좋으시대요.'),
      O('겉옷에 티가 적게 남', '겉옷 입어도 티가 거의 안 났어요.', '겉옷 위로 티가 잘 안 난대요.'),
      O('바지를 입었을 때 자연스러움', '바지 입었을 때도 라인이 자연스러웠어요.', '바지 입으셔도 자연스럽대요.'),
      O('얇은 옷에도 부담이 적음', '얇은 옷 입는 날에도 부담이 덜했어요.', '얇은 옷에도 부담 없으시대요.'),
      O('색상이 마음에 듦', '색이 마음에 들었어요.', '색을 마음에 들어 하셨어요.'),
      O('디자인이 깔끔함', '디자인이 깔끔해요.', '디자인이 깔끔하대요.'),
      O('패드 부분이 눈에 띔', '패드 부분은 보면 티가 좀 나요.', '패드 부분이 좀 보인다고 하세요.', { neg: 1, no: '일반 속옷처럼 보임' }),
      O('디자인이 다소 아쉬움', '디자인은 조금 아쉬웠어요.', '디자인은 조금 아쉽대요.', { neg: 1 }),
      O('색상 선택지가 아쉬움', '색상이 더 다양하면 좋겠어요.', '색이 더 있었으면 하세요.', { neg: 1 }),
      O('보통', '', '', { ex: 1 })] },
    { id: 'q12', title: '세탁은 어떻게 하셨나요?', m: 1, max: 3, opts: [
      O('손세탁함', '손빨래로 빨았어요.', '손빨래로 빨았어요.'),
      O('세탁망을 사용함', '세탁망에 넣어서 돌렸어요.', '세탁망에 넣어서 돌렸어요.'),
      O('세탁기를 사용함', '세탁기에 그냥 돌렸어요.', '세탁기에 그냥 돌렸어요.'),
      O('세탁 후 변형이 없었음', '빨고 나서도 모양이 그대로예요.', '빨고 나서도 모양이 그대로예요.', { no: '세탁 후 변형이 있었음' }),
      O('세탁 후에도 부드러움', '빨아도 부드러운 건 그대로였어요.', '빨아도 부드러운 건 그대로였어요.'),
      O('세탁 후에도 탄탄함', '빨고 나서도 탄탄했어요.', '빨고 나서도 탄탄했어요.'),
      O('건조가 빠른 편', '생각보다 빨리 말랐어요.', '생각보다 빨리 말랐어요.', { no: '건조에 시간이 걸림' }),
      O('건조에 시간이 걸림', '패드 부분은 마르는 데 시간이 좀 걸렸어요.', '패드 부분은 마르는 데 시간이 좀 걸렸어요.', { neg: 1, no: '건조가 빠른 편' }),
      O('세탁이 간편함', '빨래하는 게 번거롭지 않았어요.', '빨래가 번거롭지 않았어요.'),
      O('세탁 후 변형이 있었음', '빨고 나니 모양이 조금 변했어요.', '빨고 나니 모양이 조금 변했어요.', { neg: 1, no: '세탁 후 변형이 없었음' }),
      O('보풀이 발생함', '보풀이 조금 일어났어요.', '보풀이 조금 일어났어요.', { neg: 1 }),
      O('올풀림이 발생함', '올이 조금 풀린 데가 있었어요.', '올이 조금 풀린 데가 있었어요.', { neg: 1 }),
      O('아직 세탁하지 않음', '', '', { ex: 1 })] },
    { id: 'q13', title: '전에는 무엇을 쓰셨나요?', m: 0, opts: [
      O('일반 속옷', '전에는 일반 속옷만 입었어요.', '전에는 일반 속옷만 입으셨어요.'),
      O('일회용 요실금 패드', '전에는 일회용 패드를 썼어요.', '전에는 일회용 패드를 쓰셨어요.'),
      O('일회용 요실금 팬티', '전에는 일회용 팬티를 썼어요.', '전에는 일회용 팬티를 쓰셨어요.'),
      O('타사 기능성 속옷', '다른 브랜드 기능성 속옷을 입어 봤었어요.', '다른 브랜드 기능성 속옷을 입으셨었어요.'),
      O('샐리브 다른 제품', '샐리브 다른 제품을 먼저 써 봤어요.', '샐리브 다른 제품을 먼저 입어 보셨어요.'),
      O('샐리브 동일 제품', '같은 제품을 전에도 입었어요.', '같은 제품을 전에도 입으셨어요.'),
      O('처음 사용하는 제품', '', '', { ex: 1 })] },
    { id: 'q14', title: '전에 쓰던 것과 비교하면요?', m: 1, max: 3, opts: [
      O('더 편함', '전에 쓰던 것보다 편해요.', '전에 쓰시던 것보다 편하대요.', { no: '기존 제품이 더 만족스러움' }),
      O('더 부드러움', '촉감은 이게 더 부드러워요.', '촉감은 이게 더 부드럽대요.'),
      O('더 얇음', '두께는 이게 더 얇아요.', '두께는 이게 더 얇대요.'),
      O('활동하기 편함', '움직이기는 이게 더 편했어요.', '움직이기는 이게 더 편하대요.'),
      O('겉옷에 티가 덜 남', '겉옷 위로 티 나는 건 이게 덜해요.', '겉옷 위로 티가 덜 난대요.'),
      O('흡수력이 더 만족스러움', '흡수는 이게 더 마음에 들었어요.', '흡수는 이게 더 낫대요.', { req: 'absorb' }),
      O('냄새가 덜 신경 쓰임', '냄새는 이게 덜 신경 쓰였어요.', '냄새는 이게 덜 신경 쓰인대요.'),
      O('세탁 및 관리가 편함', '관리하기는 이게 편해요.', '관리는 이게 편해요.', { req: 'washed' }),
      O('가격 부담이 적음', '가격 부담은 오히려 덜해요.', '가격 부담은 오히려 덜해요.', { no: '가격 부담이 더 큼' }),
      O('가격 부담이 더 큼', '가격은 이쪽이 더 부담돼요.', '가격은 이쪽이 더 부담돼요.', { neg: 1, no: '가격 부담이 적음' }),
      O('기존 제품과 비슷함', '전에 쓰던 거랑 큰 차이는 없었어요.', '전 거랑 큰 차이는 없대요.', { ex: 1 }),
      O('기존 제품이 더 만족스러움', '솔직히 전에 쓰던 게 더 맞았어요.', '전에 쓰시던 게 더 낫대요.', { neg: 1, no: '더 편함' }),
      O('비교하기 어려움', '', '', { ex: 1 })] },
    { id: 'q15', title: '입어 보신 가족분 반응은요?', m: 1, max: 3, opts: [
      O('편하다고 함', '', '{w가} 편하다고 하세요.'),
      O('부드럽다고 함', '', '{w가} 부드럽다고 좋아하셨어요.'),
      O('사이즈가 잘 맞는다고 함', '', '사이즈가 잘 맞는다고 하셨어요.', { no: '사이즈가 아쉽다고 함' }),
      O('외출할 때 자주 착용함', '', '외출하실 때 자주 챙겨 입으세요.'),
      O('일반 속옷처럼 착용함', '', '그냥 일반 속옷처럼 입으세요.'),
      O('추가로 구매해 달라고 함', '', '더 사 달라고 하셨어요.'),
      O('기존 제품보다 마음에 들어 함', '', '전에 쓰시던 것보다 마음에 들어 하세요.'),
      O('디자인을 마음에 들어 함', '', '디자인을 마음에 들어 하셨어요.'),
      O('사이즈가 아쉽다고 함', '', '사이즈는 좀 아쉽다고 하셨어요.', { neg: 1, no: '사이즈가 잘 맞는다고 함' }),
      O('착용감이 불편하다고 함', '', '착용감은 좀 불편하다고 하셨어요.', { neg: 1, no: '편하다고 함' }),
      O('아직 반응을 듣지 못함', '', '', { ex: 1 })] },
    { id: 'q16', title: '가격은 어떻게 느끼셨나요?', m: 0, opts: [
      O('가격 대비 만족', '가격 생각하면 만족해요.', '가격 생각하면 만족해요.'),
      O('품질을 고려하면 적당함', '품질 생각하면 가격은 적당한 것 같아요.', '품질 생각하면 가격은 적당한 것 같아요.'),
      O('다소 비싸지만 만족', '가격이 조금 있긴 한데 만족해요.', '가격이 조금 있긴 한데 만족해요.'),
      O('가격 부담이 있음', '가격은 조금 부담이에요.', '가격은 조금 부담이에요.', { neg: 1 }),
      O('할인할 때 구매하고 싶음', '할인할 때 사면 좋겠어요.', '할인할 때 사면 좋겠어요.'),
      O('가격을 잘 모르겠음', '', '')] },
    { id: 'q17', title: '다시 살 생각이 있나요?', m: 0, opts: [
      O('추가 구매 의향 있음', '몇 장 더 사 둘 생각이에요.', '몇 장 더 사 드릴 생각이에요.'),
      O('실제로 추가 구매함', '그래서 몇 장 더 샀어요.', '그래서 몇 장 더 사 드렸어요.'),
      O('다른 색상 구매 고려', '다음엔 다른 색으로 사 보려고요.', '다음엔 다른 색으로 사 드리려고요.'),
      O('다른 제품도 사용해 보고 싶음', '샐리브 다른 제품도 궁금해졌어요.', '샐리브 다른 제품도 써 보시게 하려고요.'),
      O('가족에게 선물하고 싶음', '가족한테도 하나 사 주고 싶어요.', '다른 가족한테도 사 드리고 싶어요.'),
      O('할인할 때 구매 고려', '할인할 때 더 살까 해요.', '할인할 때 더 사 드릴까 해요.'),
      O('조금 더 사용해 보고 결정', '더 살지는 좀 더 입어 보고 정하려고요.', '더 살지는 좀 더 입어 보시고 정하려고요.'),
      O('재구매 의향 없음', '다시 살 것 같지는 않아요.', '다시 사 드릴 것 같지는 않아요.', { neg: 1 }),
      O('잘 모르겠음', '', '')] },
    { id: 'q18', title: '가장 만족한 부분은? (최대 2개)', m: 1, max: 2, opts: [
      '착용감', '흡수력', '냄새 관리', '소재', '신축성', '디자인', '두께', '사이즈', '활동성', '세탁 편의성', '가격', '내구성']
      .map(t => O(t)).concat([O('특별히 없음', '', '', { ex: 1 }), O('아직 판단하기 어려움', '', '', { ex: 1 })]) },
    { id: 'q19', title: '제품을 처음 받아 보고 눈에 띈 점은?', m: 1, max: 3, opts: [
      O('바느질 마감이 깔끔함', '받아 보니 바느질 마감부터 깔끔했어요.', '받아 보니 바느질 마감부터 깔끔했어요.'),
      O('패드 부분이 도톰함', '안쪽 패드 부분이 생각보다 도톰했어요.', '안쪽 패드 부분이 생각보다 도톰했어요.'),
      O('패드 면적이 넓음', '패드가 넓게 들어가 있어서 든든해 보였어요.', '패드가 넓게 들어가 있어서 든든해 보였어요.'),
      O('배까지 감싸는 높이', '허리선이 배까지 올라와서 안정감 있게 감싸 줘요.', '허리선이 배까지 올라와서 안정감 있게 감싸 준대요.'),
      O('원단이 고급스러워 보임', '원단이 생각보다 고급스러워 보였어요.', '원단이 생각보다 고급스러워 보였어요.'),
      O('생각보다 가벼움', '손에 들어 보니 생각보다 가벼웠어요.', '손에 들어 보니 생각보다 가벼웠어요.'),
      O('여러 장이라 번갈아 입기 좋음', '여러 장이라 번갈아 입기 좋겠다 싶었어요.', '여러 장이라 번갈아 입으시기 좋겠다 싶었어요.'),
      O('포장이 깔끔함', '포장도 깔끔하게 와서 기분 좋았어요.', '포장도 깔끔하게 와서 선물로 드리기 좋았어요.'),
      O('생각보다 두툼함', '생각보다는 두툼한 편이었어요.', '생각보다는 두툼한 편이었어요.', { neg: 1 }),
      O('특별히 없음', '', '', { ex: 1 })] },
  ];
  const QM = Object.fromEntries(Q.map(q => [q.id, q]));

  // ── 유틸 ──
  const hash = s => { let h = 2166136261; for (const ch of String(s)) h = Math.imul(h ^ ch.charCodeAt(0), 16777619); return h >>> 0; };
  const rng = seed => { let a = hash(seed); return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
  const pick = (r, arr) => arr[Math.floor(r() * arr.length)];
  const shuffle = (r, arr) => { const a = arr.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const batchim = w => { const c = w.charCodeAt(w.length - 1) - 0xAC00; return c >= 0 && c <= 11171 && c % 28 !== 0; };
  const has = (ans, q, t) => (ans[q] || []).includes(t);
  const jo = (w, a, b) => w + (batchim(w) ? a : b);
  const joinAnd = ws => ws.length < 2 ? ws.join('') : ws.slice(0, -1).map(x => jo(x, '이랑', '랑')).join(' ') + ' ' + ws[ws.length - 1];
  // 착용 상황을 말로 풀기
  const SIT = { 출퇴근: '출퇴근할 때', '사무실 근무': '사무실에서 일할 때', '장시간 앉아 있을 때': '오래 앉아 있을 때', '장시간 서 있을 때': '오래 서 있을 때',
    운전: '운전할 때', '대중교통 이용': '버스나 지하철 탈 때', 산책: '산책할 때', 등산: '등산 갈 때', 골프: '골프 칠 때', '가벼운 운동': '가볍게 운동할 때',
    헬스: '헬스할 때', 장보기: '장 보러 갈 때', 집안일: '집안일할 때', '병원 방문': '병원 갈 때', '국내 여행': '여행 갈 때', '해외 여행': '해외여행 갈 때',
    '장거리 이동': '멀리 이동할 때', '친구 및 지인 모임': '모임 있을 때', '가족 행사': '가족 행사 있을 때', 취침: '잘 때', '실내 일상생활': '집에 있을 때', '야외 활동': '밖에서 활동할 때' };

  // ── 질문 배정 ──
  // history: {qid: 최근 배정 횟수}. 링크에는 우선순위 목록 x와 추가 질문 수 n을 담는다.
  function plan(productKey, id, history = {}) {
    const P = PRODUCTS[productKey];
    if (!P) throw new Error('모르는 제품: ' + productKey);
    const r = rng(id);
    const score = q => (P.focus.includes(q) ? 30 - P.focus.indexOf(q) * 3 : 0) + (LACKING.includes(q) ? 10 : 0)
      - (history[q] || 0) * 4 + r() * 8;
    const x = EXTRA_POOL.filter(q => q !== 'q15').sort((a, b) => score(b) - score(a));
    return { i: id, p: productKey, x, n: 3 + Math.floor(r() * 3) }; // 공통 4 + 3~5 + 마지막 1 = 8~10문항
  }

  const notWorn = ans => has(ans, 'q3', '아직 착용 전') || has(ans, 'q4', '아직 사용 전');
  // 이 질문을 지금 물을 수 있나
  function askable(qid, ans) {
    const fam = ans.q1 && ans.q1[0] !== '본인';
    if (qid === 'q15') return !!fam;
    if (notWorn(ans) && ['q5', 'q6', 'q9', 'q10', 'q12', 'q14', 'q15'].includes(qid)) return false;
    if (qid === 'q14') return !!ans.q13 && !has(ans, 'q13', '처음 사용하는 제품');
    return true;
  }
  // 지금까지 응답으로 정해지는 질문 순서. 공통 3 → 추가 n개 → 마지막 1
  function sequence(cfg, ans) {
    const seq = COMMON.slice();
    if (COMMON.some(q => !ans[q])) return seq.concat(['…']);
    const extras = [];
    if (askable('q15', ans)) extras.push('q15'); // 가족이면 반응 질문을 꼭 넣는다
    const P = PRODUCTS[cfg.p];
    let order = cfg.x.slice();
    if (ans.q1[0] === '본인') order = ['q6'].concat(order.filter(q => q !== 'q6')); // 본인 → 착용감 먼저
    for (const q of order) {
      if (extras.length >= cfg.n) break;
      if (q === 'q14' && !extras.includes('q13')) {
        // 비교는 기존 제품 질문 뒤에만. 자리가 2개 남아야 넣는다
        if (extras.length + 2 > cfg.n || !askable('q13', ans)) continue;
        extras.push('q13');
        if (ans.q13 && askable('q14', ans)) extras.push('q14');
        continue;
      }
      if (!extras.includes(q) && askable(q, ans)) extras.push(q);
    }
    // q13에 '처음 사용'이 답이면 q14를 빼고, 다음 우선순위로 한 칸을 채운다
    const out = extras.filter(q => q !== 'q14' || askable('q14', ans));
    if (out.length < cfg.n) for (const q of order) { if (out.length >= cfg.n) break; if (!out.includes(q) && q !== 'q14' && askable(q, ans)) out.push(q); }
    void P;
    return seq.concat(out, [LAST]);
  }
  // 선택지 목록(제품 전용·조건 반영)
  function options(qid, cfg, ans) {
    const absorb = ans.q9 && !has(ans, 'q9', '아직 흡수 상황을 경험하지 않음') && !has(ans, 'q9', '판단하기 어려움');
    const washed = ans.q12 && !has(ans, 'q12', '아직 세탁하지 않음');
    const G = { 어머니: 'f', 할머니: 'f', 아버지: 'm', 할아버지: 'm' }; // 남성 제품엔 어머니·할머니를 안 보인다
    return QM[qid].opts.filter(o => (!o.only || o.only.includes(cfg.p)) && (qid !== 'q1' || !G[o.t] || G[o.t] === PRODUCTS[cfg.p].g) &&
      (!o.req || (o.req === 'absorb' ? absorb : washed)));
  }
  // 선택 토글: 단독 선택지·반대 선택지·최대 개수 처리. 새 배열을 돌려준다
  function toggle(qid, cur, t) {
    const q = QM[qid], o = q.opts.find(x => x.t === t);
    if (!q.m) return [t];
    if (cur.includes(t)) return cur.filter(x => x !== t);
    if (o.ex) return [t];
    let next = cur.filter(x => !q.opts.find(y => y.t === x).ex && x !== o.no && q.opts.find(y => y.t === x).no !== t);
    if (q.max && next.length >= q.max) return cur; // 꽉 찼으면 무시(화면에서 안내)
    return next.concat(t);
  }

  // ── 초안 생성 ──
  const WORD = { 어머니: ['엄마', '어머니'], 아버지: ['아빠', '아버지'], 할머니: ['할머니'], 할아버지: ['할아버지'], '기타 가족': ['가족'] };
  // opts.withCons: 체험단이 고른 아쉬운 점을 끝에 한 줄로 넣은 판. 기본은 장점 위주(아쉬운 점은 화면에 따로 보여 체험단이 넣을지 정한다)
  function draftX(resp, opts = {}) {
    const P = PRODUCTS[resp.p], ans = resp.a, r = rng(resp.i + '|draft');
    const who = ans.q1[0], fam = who !== '본인';
    const w = who === '배우자' ? (P.g === 'm' ? '남편' : '아내') : fam ? pick(r, WORD[who]) : '';
    const fill = s => s.replace(/\{w가\}/g, w + (batchim(w) ? '이' : '가')).replace(/\{w께\}/g, w + (who === '배우자' ? '에게' : '께')).replace(/\{w\}/g, w);
    const ALT = (typeof module !== 'undefined' ? require('./alt.js') : root.RC_ALT) || {};
    const sent = (qid, t) => { const o = QM[qid].opts.find(x => x.t === t); if (!o) return '';
      const base = fam ? o.f : o.s, alt = o.neg || !base ? [] : (ALT[qid + ':' + t]?.[fam ? 1 : 0] || []).filter(Boolean); // 같은 답도 사람마다 다른 표현
      return fill(alt.length ? pick(r, [base, ...alt]) : base); };
    const sel = qid => ans[qid] || [];
    const list = (qid, k = 3) => { // 부정은 반드시 남기고 나머지는 섞어 k개
      const all = sel(qid), negs = all.filter(t => QM[qid].opts.find(o => o.t === t)?.neg);
      return shuffle(r, all.filter(t => !negs.includes(t))).slice(0, Math.max(0, k - negs.length)).concat(negs);
    };
    const k = 1 + Math.floor(r() * 3); // 항목당 문장 수 → 글 길이 다양화
    const S = {};
    // 계기
    const why = list('q2', Math.min(2, k + 1)).map(t => sent('q2', t)).filter(Boolean);
    const kwName = P.short + (P.short.endsWith('팬티') ? '를' : ' 요실금팬티를'); // 키워드: 상품명 + 요실금팬티 한 번
    const bridge = fam ? pick(r, [`그래서 ${fill('{w께}')} ${jo(P.short, '을', '를')} 드려 봤어요.`, `그러던 차에 ${jo(P.short, '을', '를')} 받아서 ${fill('{w께}')} 드렸어요.`])
      : pick(r, [`그래서 ${kwName} 입어 보게 됐어요.`, `마침 ${kwName} 받아서 입어 봤어요.`]);
    S.why = why.length ? why.concat(bridge) : [fam ? `${fill('{w께}')} ${jo(P.short, '을', '를')} 드려 봤어요.` : `${jo(P.short, '을', '를')} 입어 봤어요.`];
    // 상황·기간·시간
    const sit = sel('q3').filter(t => t !== '아직 착용 전');
    const when = [];
    if (sit.length) {
      const ss = shuffle(r, sit).slice(0, 3).map(t => SIT[t]);
      const s3 = ss.length === 2 ? ss[0] + '나 ' + ss[1] : ss.join(', ');
      when.push(fam ? pick(r, [`주로 ${s3} 입으셨어요.`, `${s3} 챙겨 입으셨어요.`]) : pick(r, [`주로 ${s3} 입었어요.`, `${s3} 입어 봤어요.`]));
    } else if (notWorn(ans)) when.push(fam ? '아직 본격적으로 입어 보시진 않았어요.' : '아직 본격적으로 입어 보진 않았어요.');
    for (const q of ['q4', 'q5']) for (const t of sel(q)) { const s = sent(q, t); if (s && !(t === '취침 시간 동안' && sit.includes('취침'))) when.push(s); } // 잘 때 두 번 말하지 않게
    S.when = when;
    // 착용감·소재
    S.feel = list('q6', k).map(t => sent('q6', t)).filter(Boolean);
    const matAll = list('q7', 3).filter(t => sent('q7', t)), matNeg = matAll.filter(t => QM.q7.opts.find(o => o.t === t).neg);
    const mat = matAll.filter(t => !matNeg.includes(t)); // 아쉬운 촉감은 따로 문장으로(끝의 아쉬운 점으로 모인다)
    if (mat.length) {
      const o = mat.map(t => QM.q7.opts.find(x => x.t === t));
      const tail = fam ? o[o.length - 1].f : o[o.length - 1].s;
      const head = o.slice(0, -1).map(x => x.c).join(' ');
      const lead = pick(r, ['원단은 ', '만져 보면 ', '천은 ', '']);
      S.feel.push((lead + (head ? head + ' ' : '') + tail + '.').replace(/\s+/g, ' '));
    }
    for (const t of matNeg) S.feel.push(sent('q7', t) + '.');
    S.first = list('q19', 3).map(t => sent('q19', t)).filter(Boolean);
    S.size = sel('q8').map(t => sent('q8', t)).filter(Boolean);
    S.absorb = sel('q9').map(t => sent('q9', t)).filter(Boolean);
    S.odor = sel('q10').map(t => sent('q10', t)).filter(Boolean);
    S.look = list('q11', k).map(t => sent('q11', t)).filter(Boolean);
    S.wash = list('q12', k + 1).map(t => sent('q12', t)).filter(Boolean);
    if (has(ans, 'q12', '손세탁함') && has(ans, 'q12', '세탁기를 사용함')) // 둘 다 골랐으면 한 문장으로
      S.wash = ['손빨래도 해 보고 세탁기에도 돌려 봤어요.'].concat(S.wash.filter(x => x !== sent('q12', '손세탁함') && x !== sent('q12', '세탁기를 사용함')));
    S.cmp = sel('q13').map(t => sent('q13', t)).filter(Boolean).concat(list('q14', k).map(t => sent('q14', t)).filter(Boolean));
    S.react = list('q15', k + 1).map(t => sent('q15', t)).filter(Boolean);
    S.price = sel('q16').map(t => sent('q16', t)).filter(Boolean);
    S.again = sel('q17').map(t => sent('q17', t)).filter(Boolean);
    const best = sel('q18').filter(t => !['특별히 없음', '아직 판단하기 어려움'].includes(t));
    const bw = joinAnd(best);
    S.best = best.length ? [pick(r, [`제일 마음에 든 건 ${jo(bw, '이에요', '예요')}.`, `${jo(bw, '은', '는')} 확실히 만족스러웠어요.`, `무엇보다 ${jo(bw, '이', '가')} 좋았어요.`])]
      : has(ans, 'q18', '아직 판단하기 어려움') ? ['어떤 점이 제일 좋은지는 좀 더 입어 봐야 알 것 같아요.'] : [];
    // 장점이 먼저 보이게: 아쉬운 점은 각 덩어리에서 빼서 끝에 한 번에, 부드럽게 (체험단이 고른 것은 지우지 않는다)
    const negSet = new Set(Q.flatMap(q => q.opts.filter(o => o.neg).map(o => fill(fam ? o.f : o.s).replace(/\.$/, ''))));
    const cons = [];
    for (const key of Object.keys(S)) { const keep = []; for (const x of S[key]) (negSet.has(x.replace(/\.$/, '')) ? cons : keep).push(x); S[key] = keep; }
    if (cons.length) cons[0] = pick(r, ['굳이 아쉬운 점을 꼽자면 ', '굳이 꼽자면 ', '아쉬운 점이라면 ']) + cons[0].replace(/^(다만|그런데|근데) /, '');
    S.cons = opts.withCons ? cons : [];
    // 장점·특징 정리 한 줄 (고른 답에서만 뽑는다) + 키워드
    const FEAT = { '일반 속옷처럼 보임': '일반 속옷 같은', '겉옷에 티가 적게 남': '티 안 나는', '얇은 옷에도 부담이 적음': '티 안 나는', '생각보다 얇음': '얇은', '더 얇음': '얇은',
      '부드러움': '부드러운', '몸에 부드럽게 밀착됨': '부드러운', '세탁이 간편함': '빨아 쓰기 편한', '이전보다 냄새가 덜 신경 쓰임': '냄새 걱정 덜한', '장시간 착용 후에도 만족함': '냄새 걱정 덜한',
      '예상보다 흡수가 잘됐음': '흡수 잘되는', '흡수 후 비교적 쾌적했음': '뽀송한', '움직이기 편함': '활동하기 편한', '허리 조임이 적음': '조이지 않는', '장시간 착용해도 편함': '오래 입어도 편한',
      '건조가 빠른 편': '빨리 마르는', '일반 속옷과 비슷함': '일반 속옷 같은', '자는 동안 뒤척여도 편함': '자면서도 편한',
      '바느질 마감이 깔끔함': '마감 깔끔한', '패드 부분이 도톰함': '패드가 도톰한', '패드 면적이 넓음': '패드가 넓은', '생각보다 가벼움': '가벼운' };
    const feats = [...new Set(Object.values(ans).flat().map(t => FEAT[t]).filter(Boolean))];
    const sum = shuffle(r, feats).slice(0, 3);
    S.sum = sum.length >= 2 ? [pick(r, [`정리하면 ${sum.join(', ')} 요실금팬티예요.`, `한 줄로 말하면 ${sum.join(', ')} 요실금팬티.`, `${sum.join(', ')} 요실금팬티 찾는 분께 괜찮을 것 같아요.`])] : [];
    // 시작 방식(다양성): 결론·장점 / 계기 / 상황 / 가족 반응
    const starts = ['why', best.length ? 'best' : 'why', 'when', S.feel.length ? 'feel' : 'why'].concat(S.react.length ? ['react'] : []).filter(x => S[x].length);
    const start = r() < .5 ? 'why' : pick(r, starts); // 쿠팡 정성 리뷰는 대부분 계기부터 시작
    const middle = shuffle(r, ['feel', 'size', 'absorb', 'odor', 'look', 'wash', 'cmp', 'react']);
    const head = ['why', 'when', 'first'].filter(x => x !== start), tail = ['price', 'best', 'cons', 'sum', 'again'].filter(x => x !== start);
    const order = [start].concat(head, middle.filter(x => x !== start), tail);
    if (fam && ['react', 'feel'].includes(start) && !S[start][0].includes(w)) S[start][0] = fill('{w가} ') + S[start][0]; // 첫 문장엔 누가 입었는지
    if (fam) { const subj = fill('{w가} '); let n = 0; for (const x of order) for (let i = 0; i < (S[x] || []).length; i++) if (S[x][i].includes(subj) && n++ >= 2) S[x][i] = S[x][i].replace(subj, ''); } // 주어 반복은 두 번까지
    const negBare = new Set([...negSet, ...cons]);
    // 작성자 성향: 앞서 만든 초안들(opts.avoid)과 최대한 다르게
    const pr = opts.prof ? normProf(opts.prof) : persona(rng(resp.i + '|persona'), opts.avoid || []);
    // 마무리
    const okAgain = S.again.length && !consOf(resp).some(t => S.again.join().includes(t));
    const FOR = { 어머니: '부모님', 아버지: '부모님', 할머니: '어르신', 할아버지: '어르신', 배우자: w, '기타 가족': '가족' };
    let close = [], tags = '';
    const cl = pr.close === '재구매' && !okAgain ? '추천' : pr.close;
    if (cl === '추천' && (best.length || feats.length) && !has(ans, 'q17', '재구매 의향 없음'))
      close = [fam ? pick(r, [`${FOR[who]} 선물 고민하시는 분들께 추천드려요.`, `${fill('{w께}')} 드릴 요실금팬티 찾는 분들께 추천해요.`, `${FOR[who]} 챙겨 드리고 싶은 분들께 괜찮을 것 같아요.`])
        : pick(r, ['비슷한 고민 있으신 분들께 추천해요.', '요실금팬티 처음 고민하시는 분들도 부담 없이 입어 보셔도 될 것 같아요.', '저처럼 신경 쓰이는 분들은 한번 입어 보셔도 좋을 것 같아요.'])];
    else if (cl === '재구매') close = [pick(r, ['다음에도 이걸로 살 것 같아요.', '재구매 의사 있어요.', '떨어지면 또 살 생각이에요.'])];
    else if (cl === '도움') close = [pick(r, ['리뷰가 도움 되셨으면 좋겠어요.', '고민 중이신 분들께 참고가 되면 좋겠어요.', '구매 고민하시는 분들께 도움 되길 바라요.'])];
    else if (cl === '해시태그') tags = ['#요실금팬티', '#' + P.short.replace(/ /g, '')].concat(shuffle(r, feats).slice(0, 3).map(f => '#' + f.replace(/ /g, ''))).join(' ');
    S.reco = close;
    const keys = order.concat(['reco']).filter(x => S[x] && S[x].length);
    const neg = x => negBare.has(x.replace(/^(다만|그런데|근데) /, '').replace(/\.$/, ''));
    const conv = (arr, joinOK = true) => speak(arr, pr, r, neg, joinOK);
    let body;
    if (pr.layout === '항목형' || pr.layout === '항목한줄') {
      const V = HEADS[pr.vocab], sec = [];
      const secKeys = ['why', 'when', 'first'].concat(middle, ['price', 'best', 'cons', 'sum', 'again', 'reco']).filter(x => S[x] && S[x].length); // 항목형은 계기부터, 총평은 끝
      for (const x of secKeys) { const h = x === 'react' && !fam ? '' : (V[x] || ''); const last = sec[sec.length - 1];
        if (last && last.h === h) last.s.push(...S[x]); else sec.push({ h, s: [...S[x]] }); }
      let n = 0;
      const fmt = h => { const M = pr.mark; n++;
        return M === '[]' ? `[${h}]` : M === '【】' ? `【${h}】` : M === '<>' ? `<${h}>` : M === '번호' ? `${n}. ${h}` : M === '-' ? `- ${h} -` : `${M} ${h}`; };
      body = sec.map(x => { const t = conv(x.s).join(' '); return !x.h ? t : pr.layout === '항목한줄' ? `${fmt(x.h)} : ${t}` : `${fmt(x.h)}\n${t}`; })
        .join(pr.layout === '항목한줄' ? '\n' : '\n\n');
    } else {
      // 문단: 도입(계기·상황) / 첫인상 / 본문 주제 2개씩 / 마무리
      const out = [];
      for (const g of [start === 'why' ? [] : [start], ['why', 'when'].filter(x => x !== start), ['first'].filter(x => x !== start)]) {
        const b = g.map(x => S[x]).filter(b => b && b.length).flat(); if (b.length) out.push(b); }
      const mid = middle.filter(x => x !== start && S[x] && S[x].length).map(x => S[x]);
      for (let i = 0; i < mid.length; i += 2) out.push(mid.slice(i, i + 2).flat());
      const nMid = Math.ceil(mid.length / 2), nIntro = out.length - nMid;
      const outro = tail.concat(['reco']).map(x => S[x]).filter(b => b && b.length).flat();
      if (outro.length) out.push(outro);
      const ps = out.map(p => conv(p));
      if (pr.layout === '한줄씩') body = ps.map(p => p.join('\n')).join('\n\n');
      else if (pr.layout === '한줄붙임') body = ps.flat().join('\n'); // 문장마다 줄바꿈, 빈 줄 없음
      else if (pr.layout === '통글') body = ps.flat().join(' '); // 한 덩어리
      else if (pr.layout === '목록') { // 도입·마무리는 글로, 본문은 - · ✔ 1) 목록으로
        let n = 0; const li = s => (pr.mark === '1)' ? `${++n})` : pr.mark) + ' ' + s;
        const pre = ps.slice(0, nIntro).flat().join(' '), items = ps.slice(nIntro, nIntro + nMid).flat().map(li), post = ps.slice(nIntro + nMid).flat().join(' ');
        body = [pre, items.join('\n'), post].filter(Boolean).join('\n\n');
      }
      else if (pr.layout === '문단짧게') { const per = 2 + (r() < .4 ? 1 : 0); // 2~3문장 문단
        body = ps.flatMap(p => { const o = []; for (let i = 0; i < p.length; i += per) o.push(p.slice(i, i + per).join(' ')); return o; }).join('\n\n'); }
      else body = ps.map(p => p.join(' ')).join('\n\n');
    }
    body = body.replace(/\s+$/, '');
    const TE = TICEND[pr.tic];
    if (TE && !body.includes(TE.trim())) body = body.replace(/[.]*((\s*\p{Extended_Pictographic})*)$/u, TE + '$1'); // 특수 습관 쓰는 사람이면 한 번은 (끝 이모티콘 앞에)
    if (pr.emo !== '없음' && (pr.emoAt !== '중간' || !body.includes(pr.emo))) // 끝에 하나 / 반복(👍👍) / 중간에 못 넣었으면 끝에
      body = body.replace(/[.]$/, '') + ' ' + (pr.emoAt === '반복' ? pr.emo.repeat(2 + (r() < .3 ? 1 : 0)) : pr.emo);
    if (tags) body += '\n\n' + tags;
    // 제목 (쿠팡 111건 중 76%가 첫 줄 제목) — 고른 장점에서만 만든다
    const tOpts = [];
    const TT = { '일반 속옷 같은': '일반 속옷 같아요', '티 안 나는': '티가 안 나요', '얇은': '얇아서 좋아요', '부드러운': '부드러워요', '빨아 쓰기 편한': '빨아 쓰기 편해요', '냄새 걱정 덜한': '냄새 걱정이 덜해요',
      '흡수 잘되는': '흡수가 잘돼요', '뽀송한': '뽀송해요', '활동하기 편한': '움직이기 편해요', '조이지 않는': '조이지 않아요', '오래 입어도 편한': '오래 입어도 편해요', '빨리 마르는': '빨리 말라요', '자면서도 편한': '자면서도 편해요',
      '마감 깔끔한': '마감이 깔끔해요', '패드가 도톰한': '패드가 도톰해서 든든해요', '패드가 넓은': '패드가 넓어서 안심돼요', '가벼운': '가볍고 편해요' };
    if (feats.length) tOpts.push(TT[pick(r, feats)]);
    if (best.length) tOpts.push(`${jo(bw, '이', '가')} 마음에 들어요`);
    if (fam && S.react.length && start !== 'react') tOpts.push(fill('{w가} 좋아하세요')); // 반응으로 시작하면 제목과 겹친다
    if (okAgain && cl !== '재구매') tOpts.push('재구매 의사 있어요');
    if (!tOpts.length) tOpts.push(fam ? fill('{w께} 드렸어요') : '잘 입고 있어요');
    let title = speak([pick(r, tOpts)], { ...pr, emo: '없음', emoAt: '', tic: '없음', dot: '없음', join: 0 }, r, () => false)[0];
    title = pr.title === '느낌표' ? title + '!' : pr.title === '괄호' ? `[${title}]` : pr.title === '별' ? `★ ${title} ★` : pr.title === '이모지' ? (pr.emo !== '없음' ? pr.emo : pick(r, ['👍', '😊', '✨', '💜'])) + ' ' + title : pr.title === '없음' ? '' : title;
    return { text: (title ? title + '\n' : '') + body, prof: pr }; // 협찬 표시는 체험단이 직접 넣는다 (2026-12-21 사용자 결정)
  }
  const draft = (resp, opts) => draftX(resp, opts).text;
  // 여러 응답을 관리번호 순으로: 앞 초안들의 작성자 성향을 피해 가며 만든다 → { id: {text, prof} }
  function draftAll(list, opts = {}) {
    const out = {}, used = [];
    for (const r of list.slice().sort((a, b) => a.i.localeCompare(b.i))) { const d = draftX(r, { ...opts, avoid: used }); used.push(d.prof); out[r.i] = d; }
    return out;
  }

  // 체험단이 고른 아쉬운 점(선택지 문구) — 화면에서 따로 보여 준다
  const consOf = resp => Object.entries(resp.a).flatMap(([q, v]) => v.filter(t => QM[q]?.opts.find(o => o.t === t)?.neg));

  // ── 작성자 성향 (실제 리뷰 193건에서 본 방식들: 데이터/체험단/분석_경쟁사.md) ──
  // 문장 내용은 고른 답 그대로, 바뀌는 건 어미·줄바꿈·항목 머리·이모티콘·특수 습관·말버릇·제목·마무리뿐
  const EMOJI = ['😊', '🙂', '👍', '✨', '💕', '🥰', '😄', '🙏'];
  const TIC = ['~', '^^', 'ㅎㅎ', 'ㅋㅋ', '!!', '♡', ':)', 'ㅠㅠ만'];
  const PERSONA = {
    tone: ['해요', '습니다', '네요', '메모', '더라구요', '반말'],
    layout: ['문단', '문단짧게', '한줄씩', '한줄붙임', '통글', '목록', '항목형', '항목한줄'],
    mark: ['✅', '⭕', '▪️', '■', '✔️', '[]', '【】', '<>', '번호', '-'],
    vocab: [0, 1, 2],
    emo: ['없음'].concat(EMOJI), // 이모티콘 종류 (안 쓰는 사람이 가장 많게: persona()에서 60%)
    emoAt: ['끝', '중간', '반복'], // 끝에 하나 / 문장 몇 개 뒤 / 끝에 👍👍
    tic: ['없음'].concat(TIC), // 특수문자·인터넷 말투 (쓰는 사람은 한 가지만 일관되게)
    word: ['기본', '거같', '생각외로', '예상보다'], // 말버릇: 것 같→거 같, 생각보다→생각외로/예상보다
    title: ['그냥', '느낌표', '괄호', '별', '없음', '이모지'],
    close: ['추천', '재구매', '도움', '해시태그', '없음'],
    join: [0, .35, .6],
    dot: ['마침표', '없음', '섞음', '점점'],
  };
  const KEY = { tone: 3, layout: 3, emo: 2, tic: 2, title: 2, close: 2, emoAt: 1, word: 1, mark: 1, vocab: 1, join: 1, dot: 1 };
  const FREE = x => x === '없음' || x === ''; // 안 쓰는 건 여러 명이 겹쳐도 티가 안 난다 → 겹침 벌점 없음
  function persona(r, avoid) {
    const cnt = {}; for (const q of avoid) for (const d in KEY) cnt[d + q[d]] = (cnt[d + q[d]] || 0) + 1;
    let best = null, bs = -Infinity;
    for (let k = 0; k < 400; k++) {
      const p = Object.fromEntries(Object.keys(PERSONA).map(d => [d, pick(r, PERSONA[d])]));
      p.emo = r() < .6 ? '없음' : pick(r, EMOJI); p.tic = r() < .5 ? '없음' : pick(r, TIC);
      if (['문단', '문단짧게', '통글', '목록', '항목형', '항목한줄'].includes(p.layout) && ['없음', '섞음'].includes(p.dot)) p.dot = pick(r, ['마침표', '점점']); // 문장이 한 줄에 이어지면 마침표가 있어야 읽힌다
      if (p.emo !== '없음' && p.tic !== '없음' && p.dot === '점점') p.dot = '마침표'; // 특수 습관은 한 초안에 2종까지
      if (p.emo === '없음') p.emoAt = '';
      if (!['항목형', '항목한줄', '목록'].includes(p.layout)) { p.mark = ''; p.vocab = ''; }
      if (p.layout === '목록') { p.mark = pick(r, ['-', '·', '✔', '1)']); p.vocab = ''; }
      let near = 99; // 가장 비슷한 이전 초안과의 차이(클수록 좋다), 최근 20개
      for (const q of avoid.slice(-20)) { let d = 0; for (const x in KEY) if (p[x] !== q[x]) d += KEY[x]; near = Math.min(near, d); }
      let rare = 0; for (const x in KEY) if (!FREE(p[x])) rare -= (cnt[x + p[x]] || 0) * KEY[x]; // 전체적으로 덜 쓴 값 우선
      let clash = 0; // 선택지 수만큼의 최근 초안 안에서는 같은 값을 다시 안 쓴다 (5가지면 최근 4개와 모두 달라야)
      for (const x in KEY) if (PERSONA[x].length > 1 && !FREE(p[x]) && avoid.slice(-(PERSONA[x].length - 1)).some(q => q[x] === p[x])) clash += KEY[x];
      const sc = -clash * 10000 + near * 100 + rare + r();
      if (sc > bs) { bs = sc; best = p; }
    }
    return best;
  }
  // 예전에 저장된 성향(emo 하나에 특수문자까지 섞여 있던 판)을 새 형식으로
  function normProf(p) {
    if (p.tic !== undefined) return p;
    const q = { ...p, tic: '없음', word: '기본', emoAt: '' };
    if (TIC.includes(p.emo) || p.emo === '!') { q.tic = p.emo === '!' ? '!!' : p.emo; q.emo = '없음'; } else if (EMOJI.includes(p.emo)) q.emoAt = '끝'; else q.emo = '없음';
    return q;
  }
  const HEADS = [
    { feel: '착용감', size: '사이즈', absorb: '흡수력', odor: '냄새', look: '디자인', wash: '세탁', cmp: '비교', react: '반응', price: '가격', best: '총평', sum: '총평', again: '총평', cons: '아쉬운 점', first: '첫인상', reco: '총평' },
    { feel: '입어 보니', size: '핏', absorb: '흡수', odor: '냄새 걱정', look: '겉으로 보기엔', wash: '빨래', cmp: '전에 쓰던 것과', react: '가족 반응', price: '가격', best: '한 줄 정리', sum: '한 줄 정리', again: '한 줄 정리', cons: '굳이 아쉬운 점', first: '받자마자', reco: '한 줄 정리' },
    { feel: '착용감은요', size: '사이즈는요', absorb: '흡수는요', odor: '냄새는요', look: '디자인은요', wash: '세탁은요', cmp: '비교하면요', react: '반응은요', price: '가격은요', best: '결론', sum: '결론', again: '결론', cons: '아쉬운 건요', first: '받아 보니', reco: '결론' },
  ];
  const SS = Array.from({ length: 399 }, (_, i) => String.fromCharCode(0xAC00 + i * 28 + 20)).join(''); // 받침 ㅆ 글자(했·었·줬…)
  const PAST = new RegExp(`([${SS}])어요$`);
  const addB = c => String.fromCharCode(c.charCodeAt(0) + 17); // 받침 ㅂ 붙이기 (가벼→가볍)
  const FORMAL = [[/했어요$/, '했습니다'], [/었어요$/, '었습니다'], [/았어요$/, '았습니다'], [/였어요$/, '였습니다'], [/(이에요|예요)$/, '입니다'],
    [/것 같아요$/, '것 같습니다'], [/있어요$/, '있습니다'], [/없어요$/, '없습니다'], [/돼요$/, '됩니다'], [/나요$/, '납니다'], [/해요$/, '합니다'],
    [/(\S)대요$/, '$1다고 합니다'], [/세요$/, '십니다'], [/드려요$/, '드립니다'], [/거든요$/, '거든요']];
  const NEYO = [[/(싶었|이었|있었|중이었|처음이었)어요$/, '$1어요'], [/했어요$/, '했네요'], [/었어요$/, '었네요'], [/았어요$/, '았네요'], [/것 같아요$/, '것 같네요'], [/있어요$/, '있네요'], [/없어요$/, '없네요'], [/해요$/, '하네요']];
  const MEMO = [[/것 같아요$/, '것 같음'], [PAST, '$1음'], [/(이에요|예요)$/, '임'], [/있어요$/, '있음'], [/없어요$/, '없음'], [/돼요$/, '됨'], [/해요$/, '함'],
    [/(\S)대요$/, '$1다고 함'], [/세요$/, '심'], [/드려요$/, '드림'], [/나요$/, '남'], [/들어요$/, '듦'], [/워요$/, '움'], [/려고요$/, '려고 함'], [/거든요$/, '거든'], [/아요$/, '음'], [/어요$/, '음']];
  const DEO = [[PAST, '$1더라구요']];
  // 반말 혼잣말체(좋다. 편하다.) — 못 바꾸는 문장은 해요체로 남는다(실제 리뷰도 섞어 씀)
  const BAN = [[/것 같아요$/, '것 같다'], [PAST, '$1다'], [/이에요$/, '이다'], [/예요$/, '다'], [/있어요$/, '있다'], [/없어요$/, '없다'], [/돼요$/, '된다'], [/해요$/, '하다'],
    [/(\S)대요$/, '$1다고 한다'], [/세요$/, '신다'], [/드려요$/, '드린다'], [/나요$/, '난다'], [/(좋|괜찮|많|작|같|얇|낮|높|싫)아요$/, '$1다'],
    [/([가-힣])워요$/, (m, c) => (c.charCodeAt(0) - 0xAC00) % 28 ? m : addB(c) + '다']];
  const TONE = { 해요: [null, 0], 습니다: [FORMAL, .95], 네요: [NEYO, .6], 메모: [MEMO, .85], 더라구요: [DEO, .45], 반말: [BAN, .8] };
  const TICEND = { '~': '~', '^^': '^^', ㅎㅎ: ' ㅎㅎ', ㅋㅋ: ' ㅋㅋ', '!!': '!!', '♡': '♡', ':)': ' :)' };
  const HABIT = { 거같: [[/것 같/g, '거 같']], 생각외로: [[/생각보다는? /g, '생각외로 ']], 예상보다: [[/생각보다는? /g, '예상보다 ']] };
  // 문장 목록 → 그 사람 말투로. 가끔 두 문장을 "~고," 로 잇는다
  function speak(arr, pr, r, isNeg, joinOK = true) {
    const xs = arr.slice();
    if (joinOK && pr.join) for (let i = 0; i < xs.length - 1; i++) {
      const a = xs[i].replace(/\.$/, '');
      if (!isNeg(xs[i]) && !isNeg(xs[i + 1]) && r() < pr.join && /(했|었|았|였)어요$|해요$/.test(a) && a.length + xs[i + 1].length < 70) {
        xs.splice(i, 2, a.replace(/(했|었|았|였)어요$/, '$1고,').replace(/해요$/, '하고,') + ' ' + xs[i + 1]); }
    }
    const [tbl, rate] = TONE[pr.tone] || TONE.해요;
    return xs.map(x => {
      let b = x.replace(/[.]$/, ''); const ng = isNeg(x);
      for (const [re, to] of HABIT[pr.word] || []) b = b.replace(re, to);
      if (tbl && r() < rate) for (const [re, to] of tbl) if (re.test(b)) { b = b.replace(re, to); break; }
      let end = pr.dot === '없음' ? '' : pr.dot === '섞음' ? (r() < .5 ? '.' : '') : pr.dot === '점점' && r() < .3 ? '..' : '.';
      if (ng) { if (pr.tic === 'ㅠㅠ만' || (pr.tic === '없음' && r() < .3)) end = ' ㅠㅠ'; } // ㅠㅠ는 아쉬운 점에만
      else if (TICEND[pr.tic] && r() < (pr.tic === 'ㅋㅋ' ? .12 : .2)) end = TICEND[pr.tic];
      if (!ng && pr.emoAt === '중간' && r() < .22) end += ' ' + pr.emo;
      return b + end;
    });
  }

  // ── 중복 검사 (similarity.py와 같은 방식: 공백 뺀 3글자 조각) ──
  const grams = t => { t = t.replace(/\s+/g, ''); const s = new Set(); for (let i = 0; i + 3 <= t.length; i++) s.add(t.slice(i, i + 3)); return s; };
  const strip = t => String(t).replace(/^\[협찬 표시[^\]]*\]\s*/, ''); // 모든 초안에 같은 빈자리 줄은 비교에서 뺀다
  function sim(a, b) { const A = grams(strip(a)), B = grams(strip(b)); let n = 0; for (const g of A) if (B.has(g)) n++; return A.size && B.size ? n / (A.size + B.size - n) : 0; }
  // 응답(소재·의미) 중복: 고른 답 묶음이 얼마나 같은가
  function answerSim(x, y) {
    const f = a => new Set(Object.entries(a).filter(([q]) => q !== 'q1').flatMap(([q, v]) => v.map(t => q + ':' + t)));
    const A = f(x.a), B = f(y.a); let n = 0; for (const g of A) if (B.has(g)) n++;
    return A.size && B.size ? n / (A.size + B.size - n) : 0;
  }
  const encode = cfg => (typeof btoa === 'function' ? btoa(unescape(encodeURIComponent(JSON.stringify(cfg)))) : Buffer.from(JSON.stringify(cfg)).toString('base64')).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  const decode = s => { s = s.replace(/-/g, '+').replace(/_/g, '/'); return JSON.parse(typeof atob === 'function' ? decodeURIComponent(escape(atob(s))) : Buffer.from(s, 'base64').toString()); };

  // 시험용: 조건·반대 선택지·최대 개수를 지키며 무작위로 끝까지 답한다 (test 표시해서 저장할 것)
  function randomAnswers(cfg, seed) {
    const r = rng(seed), ans = {};
    for (let guard = 0; guard < 15; guard++) {
      const qid = sequence(cfg, ans).find(q => q !== '…' && !ans[q]);
      if (!qid) break;
      const q = QM[qid], opts = options(qid, cfg, ans);
      const wt = o => o.neg ? .12 : o.ex ? .25 : 1; // 실제 응답처럼 긍정 위주(경쟁사 리뷰 5·4점 61%)
      const wp = arr => { let x = r() * arr.reduce((a, o) => a + wt(o), 0); for (const o of arr) if ((x -= wt(o)) < 0) return o; return arr[0]; };
      if (!q.m) { ans[qid] = [wp(opts).t]; continue; }
      let cur = [];
      const want = 1 + Math.floor(r() * Math.min(q.max || 3, 3));
      for (let n = 0; n < 12 && cur.length < want; n++) cur = toggle(qid, cur, wp(opts.filter(o => !cur.includes(o.t))).t);
      ans[qid] = cur.length ? cur : [opts[0].t];
    }
    return ans;
  }

  const api = { PRODUCTS, Q, QM, plan, sequence, options, toggle, askable, draft, draftX, draftAll, consOf, randomAnswers, sim, answerSim, encode, decode };
  if (typeof module !== 'undefined') module.exports = api; else root.RC = api;
})(window);
