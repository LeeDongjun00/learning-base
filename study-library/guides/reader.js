import {clean, choices, unitTasks, normalized} from './tasks.js';

const slug = new URLSearchParams(location.search).get('book');
const allowed = ['japanese','travel-ja','jlpt-n5','toeic','english-talk'];
const descriptions = {
  japanese:'가나부터 친구 사이의 짧은 대화까지, 직접 읽고 말하는 첫 일본어.',
  'travel-ja':'공항에서 숙소까지, 안내를 읽고 필요한 일을 직접 부탁하는 여행 회화.',
  'jlpt-n5':'기초 문자·어휘·문법을 익히고 짧은 대화와 안내문에서 답을 찾는 N5 기초 연습.',
  toeic:'사진 묘사 유형부터 복수 문서까지, 업무 장면으로 익히는 토익 L&R 창작 연습.',
  'english-talk':'첫 만남부터 오해를 푸는 장면까지, 영화·드라마풍 창작 대화로 익히는 일상 영어.'
};
const $ = id => document.getElementById(id);
const page = $('page');
const key = 'learning-base:guide-v2:' + slug;
let book, scenes, corrections, media, storeWorks = true;
let state = {chapter:0, mode:'read', index:0, examIndex:0, answers:{}, drafts:{}, exam:{}};
function el(tag, value, cls) {
  const n = document.createElement(tag);
  if (value !== undefined) n.textContent = value;
  if (cls) n.className = cls;
  return n;
}
function button(label, action, cls) {
  const b = el('button', label, cls);
  b.type = 'button';
  b.onclick = action;
  return b;
}
function details(title, content) {
  const d = el('details');
  d.append(el('summary', title), el('p', content, 'details-body'));
  return d;
}
function save() {
  try { localStorage.setItem(key, JSON.stringify(state)); }
  catch { storeWorks = false; }
  $('status').textContent = storeWorks ? '이 기기에 학습 위치와 답안을 저장합니다.' : '이 환경에서는 현재 열어 둔 동안만 기록됩니다.';
}
function move(changes) {
  Object.assign(state, changes);
  render();
  window.scrollTo(0, 0);
}
function actions(...buttons) {
  const group = el('div', undefined, 'actions');
  group.append(...buttons);
  return group;
}
function sectionHeading(label, title) {
  page.append(el('div', label, 'eyebrow'), el('h2', title));
}
function materials(unit, showScript, m = media[unit.id]) {
  if (!m) return;
  if (m.figure) {
    const fig = el('figure');
    const img = el('img');
    img.src = 'figures/' + m.figure + '.svg';
    img.alt = m.alt;
    img.width = 480;
    img.style.height = 'auto';
    fig.append(img, el('figcaption', m.caption));
    page.append(fig, details('자료를 큰 글자로 읽기', m.alt));
  }
  if (m.audio) {
    page.append(el('p','듣기 자료 · 합성 음성','minor'));
    const audio = el('audio');
    audio.controls = true;
    audio.preload = 'metadata';
    audio.src = 'audio/' + m.audio + '.wav';
    audio.setAttribute('aria-label','듣기 자료 재생');
    page.append(audio);
    if (showScript) page.append(details('듣기 대본 펼치기',m.transcript));
  }
}
function kanaChart() {
  const panel = el('details');
  panel.append(el('summary','가나 읽기표 · 히라가나와 가타카나'));
  const rows = [
    'あアa いイi うウu えエe おオo','かカka きキki くクku けケke こコko','さサsa しシshi すスsu せセse そソso',
    'たタta ちチchi つツtsu てテte とトto','なナna にニni ぬヌnu ねネne のノno','はハha ひヒhi ふフfu へヘhe ほホho',
    'まマma みミmi むムmu めメme もモmo','やヤya - ゆユyu - よヨyo','らラra りリri るルru れレre ろロro','わワwa - - - をヲo','んンn',
    'がガga ぎギgi ぐグgu げゲge ごゴgo','ざザza じジji ずズzu ぜゼze ぞゾzo','だダda ぢヂji づヅzu でデde どドdo',
    'ばバba びビbi ぶブbu べベbe ぼボbo','ぱパpa ぴピpi ぷプpu ぺペpe ぽポpo'
  ];
  for (const row of rows) {
    const line = el('div',undefined,'kana');
    for(const pair of row.split(' ')) {
      const cell = el('span',pair === '-' ? '' : pair.slice(0,2));
      if (pair !== '-') cell.append(el('small', ' ' + pair.slice(2)));
      line.append(cell);
    }
    panel.append(line);
  }
  panel.append(el('p','きゃ(kya)는 작은 ゃ를 앞 글자와 한 박으로, きや(ki-ya)는 두 박으로 읽습니다. ー는 앞 모음을 한 박 늘입니다.'));
  return panel;
}
function read(unit) {
  sectionHeading('단원 ' + String(unit.id).padStart(2,'0') + ' / 12', unit.title);
  page.append(el('p',unit.lesson),el('aside',unit.tip));
  if (slug==='japanese' && unit.id===1) page.append(kanaChart());
  const sc = scenes[state.chapter];
  const panel = el('section',undefined,'scene');
  panel.append(el('div',book.lang==='ja'?'장면으로 읽기':'문맥으로 읽기','eyebrow'));
  const line = el('p',sc.scene.replaceAll('／','\n').replaceAll(' — ','\n'));
  line.lang = book.lang;
  panel.append(line, details('뜻과 장면 해설',sc.ko+'\n'+sc.note));
  page.append(panel,el('h3','핵심 예문'));
  const list = el('ol',undefined,'examples');
  for (const ex of unit.examples) {
    const li = el('li');
    const target = el('p',undefined,'target');
    target.lang=book.lang;
    const [before,focus,after] = ex.marked.split(/\[([^\]]+)\]/);
    target.append(before,el('span',focus,'focus'),after);
    li.append(target);
    if(ex.reading) li.append(el('div',ex.reading,'reading'));
    li.append(el('p',ex.ko));
    list.append(li);
  }
  page.append(list);
  const correction = corrections[state.chapter];
  page.append(el('h3','어디가 어색할까?'),el('p',correction.prompt),
    details('고쳐 읽기와 해설',correction.explanation));
  if(media[unit.id]) {
    page.append(el('h3','이 단원의 실전 자료'));
    materials(unit,true);
  }
  page.append(actions(button('단원 연습 시작',()=>move({mode:'practice',index:0}),'primary'),
    button(unit.practice.cases[0].audio?'듣기 연습':'자료 읽기',()=>move({mode:'practice',index:12})),
    button('표현 연습',()=>move({mode:'practice',index:20})),
    button('새 상황 문제 풀기',()=>move({mode:'practice',index:24}))));
}
function questionSelect(labels, index, callback) {
  const select = el('select');
  select.setAttribute('aria-label','문항 이동');
  labels.forEach((name,i)=>select.add(new Option((i+1)+' · '+name,i)));
  select.value=index;
  select.onchange=()=>callback(Number(select.value));
  const n=el('div',undefined,'task-nav');
  n.append(select);
  page.append(n);
}
function optionGroup(task, id, selected, onselect, lock) {
  const group=el('div',undefined,'choices');
  for(const option of choices(task,slug+':'+id)) {
    const b=button(option,()=>onselect(option));
    b.setAttribute('aria-pressed',String(selected===option));
    b.disabled=lock;
    group.append(b);
  }
  page.append(group);
}
function feedback(good,message) {
  const box=el('div',undefined,'feedback');
  box.setAttribute('role','status');
  box.append(el('strong',good?'정답':'다시 짚어 보기'),el('div',message));
  page.append(box);
}
function copyExercise(unit, task, id, label, mine, material) {
  return window.StudyCopy.panel(() => {
    const options = task.alternatives ? choices(task,slug+':'+id) : [];
    function numbered(value) {
      const index = options.indexOf(value);
      return index < 0 ? value : (index+1)+'번 · '+value;
    }
    return {
      title: [book.title,unit.id+'단원 '+unit.title,label].join(' · '),
      prompt: task.prompt,
      material: [task.schedule,task.passage,material?.alt,material?.transcript].filter(Boolean).join('\n'),
      options: options.map((option,i) => (i+1)+'. '+option),
      mine: numbered(mine()),
      model: Boolean(task.model),
      answer: task.model || numbered(task.answer),
      explanation: task.criteria || [task.why,task.contrast,task.reading,task.passage ? null : unit.tip].filter(Boolean).join('\n')
    };
  });
}
function entry(id,placeholder) {
  const field=el('textarea');
  field.setAttribute('aria-label','내 답안');
  field.placeholder=placeholder;
  field.value=state.drafts[id] || '';
  field.oninput=()=>{state.drafts[id]=field.value;save();};
  page.append(field);
  return field;
}
function practice(unit) {
  const tasks=unitTasks(unit);
  const idx=state.index,id=unit.id+'-'+idx,task=tasks[idx];
  const record=state.answers[id];
  const copy = copyExercise(unit,task,id,'연습 '+(idx+1)+' · '+task.label,
    () => record?.value ?? state.drafts[id], idx===24 ? media[unit.id] : null);
  sectionHeading('단원 '+unit.id+' · 연습 '+(idx+1)+' / '+tasks.length,task.label);
  questionSelect(tasks.map((t,i)=>{
    const a=state.answers[unit.id+'-'+i];
    return (a?(a.correct?'완료 · ':'복습 · '):'')+t.label;
  }),idx,i=>move({index:i}));
  if(idx===24) materials(unit,Boolean(record));
  if(task.passage) {
    const panel=el('section',undefined,'scene');
    panel.append(el('div',task.schedule?'인쇄된 일정표':task.audio?'방송 듣기':'자료 '+(idx<16?1:2),'eyebrow'));
    if(task.schedule || !task.audio) {
      const text=el('p',task.schedule || task.passage.replaceAll(' • ','\n').replaceAll('” “','”\n“').replaceAll('」「','」\n「'));
      text.lang=book.lang;
      panel.append(text);
    }
    page.append(panel);
    if(task.audio) materials(unit,Boolean(record),{audio:task.audio,transcript:task.passage});
  }
  page.append(el('p',task.prompt,'prompt'));
  const grade=(correct,value)=>{state.answers[id]={correct,value};render();};
  if(task.type==='pick') {
    optionGroup(task,id,record?.value,val=>grade(val===task.answer,val),Boolean(record));
    if(record) feedback(record.correct,'정답 · '+task.answer+'\n'+(task.passage?'근거 · ':'')+task.why);
  } else if(task.type==='gap') {
    page.append(el('p','단서에 맞게 빈칸을 채우세요. 제시된 표현을 기준으로 채점합니다.','minor'),
      details('표현 후보 보기',choices(task,slug+':'+id).join('　/　')));
    const input=entry(id,'빈칸의 원문 표현');
    if(record) {
      input.readOnly=true;
      feedback(record.correct,'원문 · '+task.why+(task.reading?'　('+task.reading+')':''));
    } else page.append(actions(button('원문과 대조',()=>{
      if(input.value.trim()) grade(normalized(input.value,book.lang)===normalized(task.answer,book.lang),input.value);
      else input.focus();
    },'primary')));
  } else {
    const input=entry(id,'먼저 내 표현을 써 보세요.');
    const model=el('div',undefined,'feedback');
    const reveal=button('예시 답안과 채점 기준 보기',()=>{
      if(!input.value.trim()) {input.focus();return;}
      model.hidden=false;
      reveal.hidden=true;
    });
    model.hidden=!record;
    reveal.hidden=Boolean(record);
    if(record) input.readOnly=true;
    model.append(el('strong','예시 답안'),el('p',task.model),el('strong','스스로 점검'));
    const criteria=el('ul');
    task.criteria.split(' / ').forEach(c=>criteria.append(el('li',c)));
    model.append(criteria);
    model.append(copy);
    if(!record) model.append(actions(button('두 기준 모두 충족',()=>grade(true,input.value),'primary'),
      button('보완 필요',()=>grade(false,input.value))));
    else model.append(el('p',record.correct?'내 평가 · 두 기준 충족':'내 평가 · 보완 필요'));
    page.append(reveal,model);
  }
  if(record && task.type!=='write') {
    page.append(copy);
    if(task.contrast) page.append(details('헷갈리는 두 표현 비교',task.contrast));
  }
  const nav=[];
  if(idx) nav.push(button('이전 문항',()=>move({index:idx-1})));
  if(record) nav.push(button('다시 풀기',()=>{delete state.answers[id];delete state.drafts[id];render();}));
  if(idx<tasks.length-1) nav.push(button('다음 문항',()=>move({index:idx+1}),'primary'));
  else if(unit.id<12) nav.push(button('다음 단원 읽기',()=>move({chapter:state.chapter+1,index:0,mode:'read'}),'primary'));
  else nav.push(button('종합평가로',()=>move({mode:'exam'}),'primary'));
  page.append(actions(...nav));
}
function examTask(unit) {
  return state.form==='B'?unit.examB:unit.exam;
}
function switchExam() {
  const other=state.other||{exam:{},examIndex:0,firstScore:null};
  move({...other,form:state.form==='B'?'A':'B',
    other:{exam:state.exam,examIndex:state.examIndex,firstScore:state.firstScore??null}});
}
function exam() {
  const form=state.form||'A';
  const id=unit=>'exam'+(form==='B'?'B':'')+unit.id;
  const otherButton=button('종합평가 '+(form==='A'?'B':'A')+'로 이동',switchExam);
  const units=book.chapters;
  const done=units.filter(u=>state.exam[u.id]).length;
  if(done===units.length) {
    const score=units.filter(u=>state.exam[u.id]===examTask(u).answer).length;
    state.firstScore ??= score;
    const written=units.filter(u=>state.answers[u.id+'-25']?.correct).length;
    sectionHeading('종합평가 '+form+' 결과','새 문제 '+score+' / '+units.length);
    page.append(el('p','첫 응시 '+state.firstScore+' / 12 · 이번 응시 '+score+' / 12'),
      el('p','새 장면 표현 과제 · 두 기준을 모두 충족한 단원 '+written+' / 12 (자가평가)'));
    page.append(el('aside',score>=10&&written>=9?'이 책의 학습 목표에 도달했습니다.':'이 책의 학습 목표는 종합평가 10/12 이상, 새 장면 표현 과제 9/12 이상입니다.'));
    page.append(actions(otherButton,button('종합평가 다시 풀기',()=>move({exam:{},examIndex:0}))));
    for(const u of units) {
      const t=examTask(u);
      const box=el('section',undefined,'result');
      box.append(el('strong',(state.exam[u.id]===examTask(u).answer?'정답':'오답')+' · '+u.title),el('p',t.prompt),...(t.audio?[details('듣기 대본 펼치기',t.passage)]:[]),el('div','내 선택 · '+state.exam[u.id]),el('div','정답 · '+t.answer),el('p',t.why,'minor'),
        copyExercise(u,t,id(u),'종합평가 '+form+' '+u.id,()=>state.exam[u.id]),
        button('단원 복습',()=>move({chapter:u.id-1,index:0,mode:'read'})));
      page.append(box);
    }

    return;
  }
  const i=state.examIndex,u=units[i],task=examTask(u);
  sectionHeading('종합평가 '+form+' · '+done+' / 12 응답','새 상황 '+(i+1));
  questionSelect(units.map(x=>(state.exam[x.id]?'응답 · ':'')+x.title),i,n=>move({examIndex:n}));
  if(task.audio) materials(u,false,{audio:task.audio});
  page.append(el('p',task.prompt,'prompt'));
  optionGroup(task,id(u),state.exam[u.id],value=>{
    state.exam[u.id]=value;
    const next=units.findIndex((x,n)=>n>i&&!state.exam[x.id]);
    const first=units.findIndex(x=>!state.exam[x.id]);
    move({examIndex:next>=0?next:Math.max(first,0)});
  },false);
  page.append(el('p','선택하면 다음 미응답 문제로 이동합니다. 12문항을 마치면 해설을 볼 수 있습니다.','minor'),actions(otherButton));
}
function progress() {
  const panel=el('details');
  panel.append(el('summary','학습 기준과 내 기록'));
  const written=book.chapters.filter(u=>state.answers[u.id+'-25']?.correct).length;
  const finished=book.chapters.every(u=>state.exam[u.id]);
  const score=book.chapters.filter(u=>state.exam[u.id]===examTask(u).answer).length;
  panel.append(el('p','본문 예문 96개와 별도로 총 336문항입니다. 단원마다 새 문장 12개, 자료 두 편에 걸친 8문항, 직접 표현 4개, 적용 문제와 종합 표현 과제를 풉니다. 종합평가 A와 B는 서로 다른 12문항씩이며 답안이 따로 저장됩니다.'),
    el('p','완독 후 목표는 종합평가 10/12 이상과 표현 과제 9/12 이상입니다. 표현 과제는 단원별 두 기준을 모두 만족했을 때 충족으로 기록하세요.'),
    el('p','새 장면 표현 '+written+'/12 충족 · 종합평가 '+(state.form||'A')+' '+(finished?score+'/12 정답':Object.keys(state.exam).length+'/12 응답')));
  const list=el('div',undefined,'actions');
  for(const u of book.chapters) {
    const records=Array.from({length:26},(_,i)=>state.answers[u.id+'-'+i]);
    const retry=records.findIndex(a=>a&&!a.correct);
    const next=records.findIndex(a=>!a);
    const label=records.filter(Boolean).length+'/26'+(retry>=0?' · 복습':next<0?' · 완료':'');
    list.append(button(u.id+'단원 '+label,()=>move({chapter:u.id-1,mode:'practice',index:retry>=0?retry:next>=0?next:25})));
  }
  panel.append(list);
  const container=$('progress');
  container.replaceChildren(panel);
  if(state.mode==='read') document.querySelector('nav').before(container);
  else page.after(container);
}
function render() {
  page.replaceChildren();
  $('chapter').value=state.chapter;
  for(const b of document.querySelectorAll('[data-mode]')) b.setAttribute('aria-pressed',String(b.dataset.mode===state.mode));
  const unit=book.chapters[state.chapter];
  if(state.mode==='practice') practice(unit);
  else if(state.mode==='exam') exam();
  else read(unit);
  progress();
  save();
}
async function json(name) {
  const r=await fetch(name+'.json');
  if(!r.ok) throw Error('load');
  return r.json();
}
async function openBook() {
  if(!allowed.includes(slug)) throw Error('unknown');
  const [data,allScenes,allMedia,allCorrections,practiceData]=await Promise.all([json(slug),json('scenes'),json('media'),json('corrections'),json('practice-'+slug)]);
  data.chapters.forEach((unit,i)=>{unit.practice=practiceData[i];});
  book=data;scenes=allScenes[slug];media=allMedia[slug];corrections=allCorrections[slug];
  try {
    let s=JSON.parse(localStorage.getItem(key));
    if(!s) {
      // Preserve v1 independently. Never apply its example drills to the new sentences.
      const old=JSON.parse(localStorage.getItem('learning-base:guide-v1:'+slug));
      if(old?.answers && old.drafts && old.exam) {
        s={...old,answers:{},drafts:{},exam:{}};
        for(const u of book.chapters) {
          for(const index of [24,25]) {
            const id=u.id+'-'+index;
            if(slug==='japanese' && id==='1-25') continue;
            const a=old.answers[id];
            if(a && (index===25 || choices(u.transfer,slug+':'+id).includes(a.value))) s.answers[id]=a;
            if(old.drafts[id]) s.drafts[id]=old.drafts[id];
          }
          const prior=old.exam[u.id];
          if(slug==='japanese' && u.id===9 && prior==='なるほど。') s.exam[u.id]=u.exam.answer;
          else if(choices(u.exam,slug+':exam'+u.id).includes(prior)) s.exam[u.id]=prior;
        }
        if(s.index<24) s.index=0;
      }
    }
    if(s && Number.isInteger(s.chapter) && s.chapter>=0 && s.chapter<12 && Number.isInteger(s.index) && s.index>=0 && s.index<26 && Number.isInteger(s.examIndex) && s.examIndex>=0 && s.examIndex<12 && ['read','practice','exam'].includes(s.mode) && s.answers && s.drafts && s.exam) state=s;
  } catch { /* The reader also works with temporary progress. */ }
  document.body.dataset.book=slug;
  document.title=book.title;
  $('title').textContent=book.title;
  $('series').textContent=(book.lang==='ja'?'일본어':'영어')+' 학습　/　12단원 · 336문항';
  $('intro').textContent=descriptions[slug];
  book.chapters.forEach((u,i)=>$('chapter').add(new Option(String(u.id).padStart(2,'0')+'　'+u.title,i)));
  $('chapter').onchange=()=>move({chapter:Number($('chapter').value),index:0,mode:'read'});
  for(const b of document.querySelectorAll('[data-mode]')) b.onclick=()=>move({mode:b.dataset.mode});
  render();
}
openBook().catch(()=>{
  $('title').textContent='책을 열 수 없습니다';
  page.append(el('p','내 서재에서 책을 다시 선택해 주세요.'));
});
