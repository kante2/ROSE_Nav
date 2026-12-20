import { Scene } from './scene.js';
import { report as rReport, loadData, loadPath, loadError } from './source.js';

const $ = id => document.getElementById(id);
const all = selector => [...document.querySelectorAll(selector)];
const fmt = (n, digits = 1) => Number.isFinite(n) ? n.toFixed(digits) : '—';
const pct = n => Number.isFinite(n) ? fmt(n) + '%' : '—';
const escape = s => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const icon = name => '<svg aria-hidden="true"><use href="#' + name + '"/></svg>';
const press = (key, value) => all('[data-' + key + ']').forEach(b => b.setAttribute('aria-pressed', b.dataset[key] === value));
function options(id, pairs, preferred = $(id).value) {
  const sel = $(id);
  sel.replaceChildren(...pairs.map(([v, title]) => new Option(title, String(v))));
  if (pairs.some(([v]) => String(v) === String(preferred))) sel.value = preferred;
}

const names = {sysnav:'SysNav', frontier:'Frontier', room:'Room', hull:'Hull', room_hull_R2:'ROSE-Nav R2'};
const rose = 'room_hull_R2';
const scopes = {all:'전체 환경', hb1:'홈빌딩 1 · v38 + v48', hb2:'홈빌딩 2 · v39 + v49',
  base:'기존 · v38 + v39', added:'신규 · v48 + v49', v38:'v38 · 홈빌딩 1', v39:'v39 · 홈빌딩 2',
  v48:'v48 · 홈빌딩 1', v49:'v49 · 홈빌딩 2'};
const titles = {Q1:'수량 추정', Q2:'물체 찾기', Q3:'순차 이동'};
const tasks = Object.keys(titles);
const columns = {
  Q1:['Acc','MAE','VR','Time','OFC','OFC_T','AUC'],
  Q2:['SR','SPT','AT','OFC','OFC_T','AUC','LocAcc','SPL'],
  Q3:['SR','SPT','AT','OFC','OFC_T','AUC','Entry','First','Conditional'],
  micro:['SR','SPT','AT'],
};
const csvNames = {MAE:'MAE_v',Time:'Time (s)',AT:'AT (s)',OFC:'OFC_original',OFC_T:'OFC(T)',AUC:'AUC_OFC',
  LocAcc:'LocAcc@0.5m',Entry:'Room time (s)',First:'Step 1 SR',Conditional:'Conditional SR'};
const label = {MAE:'MAE<sub>v</sub>',Time:'Time (s)',AT:'AT (s)',OFC:'기존 OFC',OFC_T:'OFC(T)',AUC:'AUC<sub>OFC</sub>',
  LocAcc:'LocAcc@0.5m',Entry:'방 진입 (s)',First:'1단계 SR',Conditional:'조건부 SR'};
const groups = {main:['Acc','SR','SR'],coverage:['OFC_T','OFC_T','OFC_T'],auc:['AUC','AUC','AUC'],
  time:['Time','AT','AT'],steps:['Entry','First','Conditional']};
const steps = ['첫 목표 방 진입', '1단계 성공', '조건부 성공'];
const lower = k => ['Time','AT','Entry','MAE'].includes(k);
const arrow = k => lower(k) ? ' ↓' : ' ↑';
const howMany = view => tasks.reduce((n,q) => n + view.counts[q][0], 0);
const mode = () => $('criterion').value;
const key = () => $('scope').value;
const weight = () => db.sets[key()].length === 1 ? 'seed' : 'question';
const current = () => db.views[key()][weight()];
const scores = () => current().modes[mode()];
const passed = r => r.task === 'Q1' ? r.correct : r['s_' + mode()];
const scene = new Scene();
let db, questions, selectedRun, selectedPolicy = rose, stat = 'main', task = 'Q2', page = 1;

// Use the original report's aggregates and its eligible groups. The cards
// never average across policies, buildings or seeds in the browser.
function chart(q, metric, title) {
  const vals = scores()[q].map(r => r.stats[metric]?.[0]);
  const ours = db.policies.indexOf(rose), value = vals[ours], baseline = vals[db.policies.indexOf('sysnav')];
  const seconds = lower(metric);
  const max = seconds ? Math.max(1, ...vals.filter(Number.isFinite)) : 100;
  let comparison = '';
  if (Number.isFinite(value) && Number.isFinite(baseline)) {
    const diff = +(value - baseline).toFixed(1);
    const bad = seconds ? diff > 0 : diff < 0;
    comparison = '<span class="delta' + (bad ? ' loss' : '') + '">' + (diff > 0 ? '+' : '') +
      fmt(diff) + (seconds ? '초' : '%p') + '</span><span class="compare">SysNav 대비</span>';
  }
  const order = [ours, ...db.policies.map((_,i) => i).filter(i => i !== ours)];
  const bars = order.map(i => {
    const bar = Math.min(100, Math.max(0, (vals[i] || 0) * 100 / max));
    return '<div class="barLabel' + (i === ours ? ' ours' : '') + '"><span>' + names[db.policies[i]] +
      '</span><span class="track"><i style="--value:' + bar + '%"></i></span><b>' + fmt(vals[i]) + '</b></div>';
  }).join('');
  const unit = metric === 'Entry' ? 'Time' : (label[metric] || metric);
  return '<article class="card chartCard"><div class="badgeLine"><span class="tag">' + q + '</span><h3>' + title +
    '</h3><span class="unit">' + unit + arrow(metric) + '</span></div><div class="big"><strong>' + fmt(value) +
    '<small>' + (value == null ? '' : seconds ? '초' : '%') + '</small></strong>' + comparison + '</div>' + bars + '</article>';
}

function charts() {
  const v = current();
  const total = howMany(v);
  const eligible = tasks.reduce((n,q) => n + v.counts[q][2], 0);
  $('cohort').textContent = 'ROSE-Nav R2 기준 · 질의 ' + total + '개 · ' + v.n.toLocaleString('ko-KR') +
    '회 · ' + (weight() === 'seed' ? '시드 평균' : '공통 시행, 질의 동일 가중');
  $('charts').innerHTML = groups[stat].map((k,i) => stat === 'steps' ?
    chart('Q3', k, steps[i]) : chart(tasks[i], k, titles[tasks[i]])).join('');
  const notes = {
    main:'Q1은 수량 정답률, Q2와 Q3는 ' + (mode() === 'near' ? '근접' : '엄격') + ' 성공률을 표시합니다.',
    coverage:'OFC(T)는 제한 시간 안에 관측 기회가 있었던 목표 물체의 외곽점 비율입니다. ' + eligible + '/' + total + '개 질의에 외곽점이 있습니다.',
    auc:'관측 범위가 일찍 넓어질수록 AUC가 커집니다. 외곽점이 있는 ' + eligible + '개 질의만 반영했습니다.',
    time:'Q1은 미응답을 600초로 포함한 평균 응답 시간, Q2와 Q3는 성공한 시행의 평균 완료 시간입니다.',
    steps:'방 밖에서 시작한 ' + v.counts.Q3[3] + '개 질의로 진입 시간을 측정합니다. 조건부 성공률은 1단계 통과 후 최종 성공한 비율입니다.'
  };
  $('formula').textContent = notes[stat] + ' 증감은 SysNav 대비 차이입니다.' +
    (weight() === 'seed' && db.views[key()].question.omitted ? ' 정책별 시행 수가 다릅니다.' : '');
  $('openR').href = $('report').href = rReport + '?weight=' + weight() + '&mode=' + mode() + '#' + key();
  press('stat', stat);
}

function metrics() {
  const rows = scores()[task], cols = columns[task];
  const best = cols.map(k => {
    const values = rows.map(r => r.stats[k]?.[0]).filter(Number.isFinite);
    return lower(k) ? Math.min(...values) : Math.max(...values);
  });
  const head = ['정책','질의','시행',...cols.map(k => (label[k] || k) + arrow(k))];
  $('metrics').innerHTML = '<table aria-label="' + task + ' 정책별 지표"><thead><tr>' +
    head.map(s => '<th scope="col">' + s + '</th>').join('') + '</tr></thead><tbody>' +
    rows.map((row,i) => {
      const p = db.policies[i];
      return '<tr class="' + (p === rose ? 'ours' : '') + '"><th scope="row">' + names[p] +
        '</th><td>' + row.q + '</td><td>' + row.n + '</td>' + cols.map((k,j) => {
          const [mean, sd, n] = row.stats[k] || [null, null, 0];
          const digits = k === 'MAE' ? 2 : 1;
          const title = '유효 ' + (weight() === 'seed' ? '시드 ' : '질의 ') + n + '개' +
            (['AUC','OFC_T'].includes(k) ? ' · 관측 지표 산출 ' + row.covered + '/' + row.n + '회' : '');
          return '<td data-key="' + k + '" class="' + (mean != null && Math.abs(mean - best[j]) < 1e-9 ? 'win' : '') + '" title="' + title + '">' + fmt(mean,digits) +
            (sd == null ? '' : '<small> ±' + fmt(sd,digits) + '</small>') + '</td>';
        }).join('') + '</tr>';
    }).join('') + '</tbody></table>';
  $('legend').textContent = '녹색은 지표별 최고 성능 · 시간은 초, MAE는 개수, 나머지는 %' +
    (weight() === 'seed' ? ' · 평균 ± 시드 표준편차' : ' · 공통 조건 외 ' + current().omitted + '회 제외');
  press('task', task);
}

function exportResults() {
  const rows = [['version','weighting','criterion','task','policy','questions','runs','metric','mean','seed_sd','valid_groups']];
  for (const q of Object.keys(columns)) {
    const group = q === 'micro' ? (weight() === 'seed' ? 'Q2+Q3 micro' : 'Q2+Q3 macro') : q;
    scores()[q].forEach((row,i) => {
      for (const k of columns[q]) {
        rows.push([db.sets[key()].join('+'),weight(),mode(),group,db.policies[i],row.q,row.n,csvNames[k] || k,...(row.stats[k] || [null,null,0])]);
      }
    });
  }
  const a = document.createElement('a');
  const csv = rows.map(row => row.map(x => '"' + String(x ?? '').replaceAll('"','""') + '"').join(',')).join('\r\n');
  a.href = URL.createObjectURL(new Blob(['\ufeff' + csv], {type:'text/csv;charset=utf-8'}));
  a.download = 'rose_nav_' + key() + '_' + weight() + '_' + mode() + '.csv';
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

function curve() {
  const r = selectedRun;
  if (!r) return;
  const T = r.task === 'Q3' ? 600 : 420;
  $('coverageNote').textContent = 'OFC(T) ' + pct(r.coverage) + ' · AUC ' + pct(r.auc) + ' · ' + T + '초 기준';
  if (r.coverage == null) {
    $('curve').innerHTML = '<p class="empty">정답 외곽점이 없어 OFC를 계산하지 않았습니다.</p>';
    return;
  }
  const w = Math.max(250, $('curve').clientWidth), right = w - 20;
  const x = t => 36 + t / T * (right - 36);
  const y = n => 130 - n * 1.16;
  const axes = [0,25,50,75,100].map(n => '<text x="29" y="' + (y(n)+4) + '" text-anchor="end">' + n +
    '%</text><path stroke="#e4e6ef" stroke-width="1" d="M36 ' + y(n) + 'H' + right + '"/>').join('') +
    [0,1,2,3,4].map(i => '<text x="' + x(i*T/4) + '" y="151" text-anchor="middle">' + (i*T/4) + 's</text>').join('');
  let level = 0, d = 'M36 130';
  for (const [t, inc] of r.curve) {
    level += inc;
    d += 'H' + x(t) + 'V' + y(level);
  }
  d += 'H' + right;
  $('curve').innerHTML = '<svg viewBox="0 0 ' + w + ' 158" role="img" aria-label="시간에 따른 누적 OFC ' + pct(r.coverage) + '">' +
    '<defs><linearGradient id="area" x2="0" y2="1"><stop stop-color="#ff688b" stop-opacity=".38"/>' +
    '<stop offset="1" stop-color="#ff688b" stop-opacity=".04"/></linearGradient></defs>' + axes +
    '<path fill="url(#area)" d="' + d + 'V130Z"/><path d="' + d + '" stroke="#f34470" fill="none" stroke-width="2.5"/>' +
    '<circle cx="' + right + '" cy="' + y(level) + '" r="4" fill="#f34470"/></svg>';
}

function selectRun(policy) {
  const q = questions[+$('runQuery').value];
  if (!q) return;
  const runs = q.runs.filter(r => r.seed === +$('seed').value);
  const r = runs.find(r => r.policy === policy) || runs[0];
  if (!r) return;
  selectedPolicy = r.policy;
  $('policies').innerHTML = db.policies.map(p => {
    const row = runs.find(u => u.policy === p);
    const start = '<button class="method" data-policy="' + p + '"';
    if (!row) return start + ' disabled><b>' + names[p] + '</b><span>기록 없음</span></button>';
    const time = row.task === 'Q1' ? row.tau : row.elapsed_s;
    return start + ' aria-pressed="' + (p === r.policy) + '"><b>' + names[p] + '</b><span>' + fmt(time) + ' s</span>' +
      '<span>OFC(T) ' + pct(row.coverage) + '</span>' + (passed(row) ? '<em>성공</em>' : '<em class="fail">실패</em>') + icon('chev') + '</button>';
  }).join('');
  const first = r['first_' + mode()];
  const info = r.task === 'Q1' ? '응답 ' + (r.pred ?? '없음') + ' · 정답 ' + r.gt :
    r.task === 'Q2' ? '최초 위치 오차 ' + (r.distance == null ? (r.loc == null ? '—' : '미응답') : fmt(r.distance, 3) + ' m') :
    '1단계 ' + (first == null ? '—' : first ? '통과' : '실패') + ' · 첫 방 진입 ' + (r.entry == null ? '대상 외' : r.entry >= 600 ? '미진입' : fmt(r.entry) + '초');
  $('runDetails').textContent = names[r.policy] + ' · ' + (r.task === 'Q1' ? '' : mode() === 'near' ? '근접 판정 · ' : '엄격 판정 · ') + info;
  if (r === selectedRun) return;
  selectedRun = r;
  $('sceneLabel').textContent = $('runBadge').textContent = names[r.policy];
  $('sceneTag').textContent = r.tag + ' · ' + r.task + ' · Seed ' + r.seed + (r.path_length_m == null ? '' : ' · ' + fmt(r.path_length_m) + ' m');
  $('sceneTag').title = r.query;
  press('house', r.scene.split('_').at(-1));
  scene.load(r.scene, loadPath(r, $('rawRun')));
  curve();
}

function seeds(preferred) {
  const q = questions[+$('runQuery').value];
  if (!q) return;
  const ids = [...new Set(q.runs.map(r => r.seed))].sort((a,b) => a-b);
  options('seed', ids.map(n => [n,'Seed ' + n]), preferred);
  $('runQuery').title = q.query;
  $('queryText').textContent = q.query;
  selectRun(selectedPolicy);
}

function queries(preferred, seed) {
  const subset = questions.filter(q => q.tag === $('version').value);
  const choices = tasks.filter(t => subset.some(q => q.task === t));
  options('runTask', choices.map(t => [t,t]));
  const eligible = subset.filter(q => q.task === $('runTask').value);
  const demo = eligible.find(q => /TV in the bedroom and go to the towel|coffee table .*then go to a bed/.test(q.query));
  options('runQuery', eligible.map(q => [q.id, q.query]), preferred ?? demo?.id);
  seeds(seed);
}

function openQuestion(id, run) {
  const q = questions[id];
  selectedPolicy = run?.policy || rose;
  $('version').value = q.tag;
  // A previous version may have had fewer tasks.
  options('runTask', tasks.map(t => [t,t]), q.task);
  queries(id, run?.seed);
}

const terms = {'침실':'bedroom','안방':'bedroom','거실':'living room','주방':'kitchen','화장실':'bathroom','변기':'toilet',
  '화분':'potted plant','램프':'lamp','조명':'lamp','침대':'bed','의자':'chair','수건':'towel','소파':'sofa',
  '에어컨':'air conditioner','테이블':'table','책상':'desk','와인':'wine','화장대':'dressing table','옷장':'wardrobe','주전자':'kettle'};
function search(reset = false) {
  if (reset) page = 1;
  const words = $('filter').value.trim().toLowerCase().split(/\s+/).map(x => terms[x] || x);
  const rows = questions.filter(q => ($('findTag').value === 'all' || q.tag === $('findTag').value) &&
    ($('findTask').value === 'all' || q.task === $('findTask').value) && words.every(w => q.query.toLowerCase().includes(w)));
  $('found').textContent = rows.length + '개';
  const n = rows.reduce((acc,q) => acc + q.runs.length, 0);
  const extra = rows.reduce((acc,q) => acc + q.runs.filter(r => !r.common).length, 0);
  $('searchNote').textContent = '전체 채점 ' + n.toLocaleString('ko-KR') + '회' + (extra ? ' (공통 조건 밖 ' + extra + '회 포함)' : '') +
    ' · 성공 / 시행 · ' + (mode() === 'near' ? '근접 SR' : '엄격 SR');
  const size = 8;
  const header = ['버전','질의',...db.policies.map(p => names[p]),'주행'];
  $('queryTable').innerHTML = !rows.length ? '<p class="empty">조건에 맞는 질의가 없습니다.</p>' :
    '<table aria-label="질의별 성공 횟수"><thead><tr>' + header.map(h => '<th scope="col">' + h + '</th>').join('') +
    '</tr></thead><tbody>' + rows.slice((page-1)*size, page*size).map(q => {
      const ratios = db.policies.map(p => {
        const runs = q.runs.filter(r => r.policy === p);
        const ok = runs.filter(passed).length;
        return '<td class="' + (runs.length && ok === runs.length ? 'win' : '') + '"><span class="methodName" aria-hidden="true">' +
          names[p].replace('ROSE-Nav R2','ROSE R2') + '</span>' + (runs.length ? ok + ' / ' + runs.length : '—') + '</td>';
      }).join('');
      return '<tr><td>' + escape(q.tag) + ' · ' + q.task + '</td><td>' + escape(q.query) + '</td>' + ratios +
        '<td><a href="#replay" data-question="' + q.id + '">보기' + icon('right') + '</a></td></tr>';
    }).join('') + '</tbody></table>';
  const count = Math.ceil(rows.length / size);
  $('pages').innerHTML = count < 2 ? '' : Array.from({length:count}, (_,i) =>
    '<button data-page="' + (i+1) + '"' + (page === i+1 ? ' aria-current="page"' : '') + '>' + (i+1) + '</button>').join('');
}

function navigation() {
  const toggle = visible => {
    $('nav').classList.toggle('open', visible);
    $('menuButton').setAttribute('aria-expanded', visible);
    $('menuButton').setAttribute('aria-label', visible ? '메뉴 닫기' : '메뉴 열기');
  };
  $('menuButton').onclick = () => toggle(!$('nav').classList.contains('open'));
  $('nav').onclick = () => toggle(false);
  document.addEventListener('keydown', e => { if (e.key === 'Escape') toggle(false); });
  const links = all('#nav a');
  function active() {
    const current = window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 2 ?
      links.at(-1) : links.filter(a => $(a.hash.slice(1)).getBoundingClientRect().top < 115).at(-1) || links[0];
    links.forEach(a => a === current ? a.setAttribute('aria-current','location') : a.removeAttribute('aria-current'));
  }
  active();
  window.addEventListener('scroll', active, {passive:true});
  $('guideBtn').onclick = () => $('guide').showModal();
  $('close').onclick = () => $('guide').close();
  $('guide').onclick = e => {
    const bounds = $('guide').getBoundingClientRect();
    if (e.clientX < bounds.left || e.clientX > bounds.right || e.clientY < bounds.top || e.clientY > bounds.bottom) $('guide').close();
  };
}

function wire() {
  $('scope').onchange = () => { charts(); metrics(); };
  $('criterion').onchange = () => { charts(); metrics(); search(); selectRun(selectedPolicy); };
  $('export').onclick = exportResults;
  all('[data-stat]').forEach(b => b.onclick = () => {
    stat = b.dataset.stat;
    if (stat === 'steps') task = 'Q3';
    charts(); metrics();
  });
  all('[data-task]').forEach(b => b.onclick = () => { task = b.dataset.task; metrics(); });
  all('[data-house]').forEach(b => b.onclick = () => {
    if (b.getAttribute('aria-pressed') === 'true') return;
    const tags = [...$('version').options].map(o => o.value).filter(t => db.tags[t] === 'home_building_' + b.dataset.house);
    const cohort = Object.values(db.sets).find(v => v.length === 2 && v.includes($('version').value) && v.some(t => tags.includes(t)));
    $('version').value = tags.find(t => cohort?.includes(t)) || tags[0];
    queries();
  });
  $('version').onchange = $('runTask').onchange = () => queries();
  $('runQuery').onchange = () => seeds();
  $('seed').onchange = () => selectRun(selectedPolicy);
  $('policies').onclick = e => {
    const b = e.target.closest('[data-policy]');
    if (b) selectRun(b.dataset.policy);
  };
  $('showRoute').onclick = () => { scene.pause(); scene.play(); };
  new ResizeObserver(curve).observe($('curve'));
  $('filter').oninput = $('findTag').onchange = $('findTask').onchange = () => search(true);
  $('queryTable').onclick = e => {
    const a = e.target.closest('[data-question]');
    if (a) openQuestion(+a.dataset.question);
  };
  $('pages').onclick = e => {
    if (!e.target.dataset.page) return;
    page = +e.target.dataset.page;
    search();
    $('queries').scrollIntoView();
  };
}

function buildingSummary(tags) {
  // Use inventory counts, independent of the selected scoring mode and number of seeds.
  const scenes = [...new Set(tags.map(tag => db.tags[tag]))].sort();
  const totals = tasks.map(() => 0);
  function row(name, versions, counts) {
    const sum = counts.reduce((a,b) => a+b, 0);
    return '<tr><th scope="row">' + escape(name) +
      (versions.length ? '<small>' + escape(versions.join(' + ')) + '</small>' : '') +
      '</th>' + [...counts,sum].map(n => '<td>' + n + '</td>').join('') + '</tr>';
  }
  $('buildingRows').innerHTML = scenes.map(scene => {
    const versions = tags.filter(t => db.tags[t] === scene);
    const counts = tasks.map((task,i) => {
      const n = versions.reduce((sum,t) => sum + db.views[t].seed.counts[task][0], 0);
      totals[i] += n;
      return n;
    });
    return row('홈빌딩 ' + scene.split('_').at(-1), versions, counts);
  }).join('');
  $('buildingTotal').innerHTML = row('전체', [], totals);
}

function dataSummary(tags) {
  buildingSummary(tags);
  const n = db.runs.length.toLocaleString('ko-KR');
  const texts = new Set(questions.map(q => q.query)).size;
  const full = db.runs.filter(r => r.common).length.toLocaleString('ko-KR');
  $('questionFile').textContent = questions.length + '개 질의 · 영어 ' + texts + '문장 · CSV';
  $('trialFile').textContent = n + '회 · 정책과 시드별 · CSV';
  $('metricFile').textContent = Object.keys(db.views).length + '개 범위 · 근접과 엄격 · CSV';
  $('dataSummary').textContent = '전체 ' + n + '회 중 공통 시행 ' + full + '회 · 버전별 상세 보기';
  $('breakdown').innerHTML = '<table aria-label="버전별 질의와 시행 수"><thead><tr><th>버전</th><th>환경</th>' +
    '<th>Q1</th><th>Q2</th><th>Q3</th><th>질의 합계</th><th>전체 시행</th><th>공통 시행</th></tr></thead><tbody>' +
    [...tags].sort((a,b) => db.tags[a].localeCompare(db.tags[b])).map(tag => {
      const v = db.views[tag];
      return '<tr><th scope="row">' + escape(tag) + '</th><td>홈빌딩 ' + escape(db.tags[tag].split('_').at(-1)) + '</td>' +
        tasks.map(q => '<td>' + v.seed.counts[q][0] + '</td>').join('') +
        '<td>' + howMany(v.seed) + '</td><td>' + v.seed.n + '</td><td>' + v.question.n + '</td></tr>';
    }).join('') + '</tbody></table>';
}

async function init() {
  db = await loadData();
  const groups = new Map();
  for (const r of db.runs) {
    const id = JSON.stringify([r.tag,r.task,r.query]);
    if (!groups.has(id)) groups.set(id, {id:groups.size, tag:r.tag, task:r.task, query:r.query, runs:[]});
    groups.get(id).runs.push(r);
  }
  questions = [...groups.values()];
  if (!questions.length) throw new Error('채점된 질의가 없습니다.');
  const tags = Object.keys(db.tags).filter(t => questions.some(q => q.tag === t)).sort();
  const params = new URLSearchParams(location.search);
  const scope = params.get('scope') || 'all';
  options('scope', Object.entries(scopes).filter(([k]) => db.views[k]), scope);
  if (params.get('mode') === 'strict') $('criterion').value = 'strict';
  options('version', tags.map(t => [t,scopes[t]]), 'v38');
  options('findTag', [['all','전체 버전'],...tags.map(t => [t,t])]);
  all('[data-house]').forEach(b => b.disabled = !tags.some(t => db.tags[t] === 'home_building_' + b.dataset.house));
  const overview = db.views.all?.question ?? current();
  $('totalQuestions').textContent = howMany(overview);
  $('totalRuns').textContent = overview.n.toLocaleString('ko-KR');
  $('totalMethods').textContent = db.policies.length;
  if (!db.views.all) $('totalRuns').nextElementSibling.textContent = '선택 범위 시행';
  dataSummary(tags);
  charts(); metrics(); search(); wire();
  const selected = db.runs.find(r => r.id && r.id === params.get('trial'));
  if (selected) openQuestion(questions.find(q => q.runs.includes(selected)).id, selected);
  else queries();
  if (['#data','#buildings','#results','#replay','#queries'].includes(location.hash)) {
    $(location.hash.slice(1)).scrollIntoView({behavior:'instant'});
  }
}
navigation();
init().catch(e => {
  console.error(e);
  $('failure').textContent = loadError;
  $('failure').hidden = false;
  $('mapState').textContent = '평가표를 확인해 주세요';
});
