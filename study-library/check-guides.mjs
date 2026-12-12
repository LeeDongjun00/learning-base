import assert from 'node:assert/strict';
import {readFile, access} from 'node:fs/promises';
import {createRequire} from 'node:module';
import {fileURLToPath} from 'node:url';
import {choices,clean,unitTasks} from './guides/tasks.js';

const root=new URL('./',import.meta.url);
const dir=new URL('guides/',root);
const json=async name=>JSON.parse(await readFile(new URL(name+'.json',dir),'utf8'));
const media=await json('media'),scenes=await json('scenes'),corrections=await json('corrections');
const slugs=['japanese','travel-ja','jlpt-n5','toeic','english-talk'];
const docs={};
for(const slug of slugs) {
  const book=docs[slug]=await json(slug);
  assert.equal(book.chapters.length,12);
  assert.equal(scenes[slug].length,12);
  assert.equal(corrections[slug].length,12);
  assert(corrections[slug].every(c=>c.prompt && c.explanation));
  assert.equal(new Set(scenes[slug].map(s=>s.scene)).size,12);
  const examples=new Set(),fresh=new Set();
  const practice=await json('practice-'+slug);
  assert.equal(practice.length,12);
  const sentences=new Set(),passages=new Set(),prompts=new Set(),models=new Set();
  const position={exam:[0,0,0],examB:[0,0,0],transfer:[0,0,0],practice:[0,0,0]};
  const longest={exam:0,examB:0,transfer:0,practice:0};
  let count=0,audioCases=0;
  const canonical=s=>s.normalize('NFKC').toLowerCase().replace(/[\s\p{P}]/gu,'');
  for(const [i,u] of book.chapters.entries()) {
    assert.equal(u.id,i+1);
    assert.equal(u.examples.length,8);
    assert(u.lesson && u.tip && scenes[slug][i].ko && scenes[slug][i].note);
    for(const row of u.examples) {
      assert.equal(row.marked.match(/\[[^\]]+\]/g)?.length,1);
      examples.add(clean(row.marked));
      if(book.lang==='ja' && /\p{Script=Han}/u.test(row.marked)) assert(row.reading, row.marked);
    }
    u.practice=practice[i];
    const {groups,cases}=u.practice;
    assert.equal(groups.length,4);
    assert.equal(cases.length,2);
    for(const group of groups) {
      assert.equal(group.items.length,3);
      for(const {marked,hint} of group.items) {
        assert(hint && marked.match(/\[[^\]]+\]/g)?.length===1);
        assert(canonical(marked.replace(/\[[^\]]+\]/,'')),marked);
        const sentence=canonical(clean(marked));
        assert(!sentences.has(sentence),marked);
        sentences.add(sentence);
      }
    }
    for(const scene of cases) {
      assert.equal(scene.questions.length,4);
      passages.add(canonical(scene.passage));
      if(scene.audio) {
        audioCases++;
        const wav=await readFile(new URL('audio/'+scene.audio+'.wav',dir));
        assert(wav.toString('ascii',0,4)==='RIFF' && wav.length>10000);
      }
    }
    const tasks=unitTasks(u);
    assert.equal(new Set(tasks.slice(0,12).map(t=>t.why.split('\n')[0])).size,12);
    assert.deepEqual(tasks.reduce((m,t)=>({...m,[t.type]:(m[t.type]||0)+1}),{}),{pick:17,gap:4,write:5});
    for(const [n,t] of [...tasks,u.exam,u.examB].entries()) {
      const key=canonical((t.passage||'')+t.prompt);
      assert(!prompts.has(key),slug+' '+t.prompt);
      prompts.add(key);
      if(t.model) {assert(!models.has(canonical(t.model)),t.model);models.add(canonical(t.model));}
      if(t.alternatives) {
        assert(t.why && t.answer && t.alternatives.every(Boolean));
        const opts=choices(t,slug+':'+(n===27?'examB'+u.id:n===26?'exam'+u.id:u.id+'-'+n));
        if(t.type!=='gap') {
          const category=n===27?'examB':n===26?'exam':n===24?'transfer':'practice';
          position[category][opts.indexOf(t.answer)]++;
          if(t.alternatives.every(v=>v.length<t.answer.length))longest[category]++;
        }
        assert.equal(new Set(opts).size,3);
        assert.equal(opts.filter(v=>v===t.answer).length,1);
      }
      if(t.type==='write') assert.equal(t.criteria.split(' / ').length,2);
    }
    for(const item of [u.transfer,u.production,u.exam]) fresh.add(item.prompt);
    assert(u.transfer.why && u.exam.why && u.production.model);
    if(slug==='toeic' && i<5) {
      assert(u.examB.passage);
      await access(new URL('audio/'+u.examB.audio+'.wav',dir));
    }
    count+=tasks.length+2;
  }
  assert.equal(examples.size,96);assert.equal(fresh.size,36);assert.equal(count,336);
  assert.equal(audioCases,slug==='toeic'?5:0);
  for(const ex of examples) assert(!sentences.has(canonical(ex)),slug+' repeats '+ex);
  assert.equal(sentences.size,144);assert.equal(models.size,60);
  assert.equal(passages.size,24);assert.equal(prompts.size,336);
  assert.deepEqual(position,{exam:[4,4,4],examB:[4,4,4],transfer:[4,4,4],practice:[64,64,64]});
  console.log(slug, 'longest correct',longest);
  for(const m of Object.values(media[slug])) {
    if(m.figure) {assert(m.alt && m.caption);await access(new URL('figures/'+m.figure+'.svg',dir));}
    if(m.audio) {const wav=await readFile(new URL('audio/'+m.audio+'.wav',dir));assert.equal(wav.toString('ascii',0,4),'RIFF');assert(wav.length>10000 && m.transcript);}
  }
  console.log(book.title,book.chapters.length,'units',examples.size,'examples',count,'tasks',prompts.size,'distinct prompts');
}
if(process.argv.includes('--browser')) {
  const require=createRequire(import.meta.url);
  const {chromium}=require('../영어/node_modules/playwright');
  const browser=await chromium.launch({channel:'msedge',headless:true});
  try {
    const url='http://127.0.0.1:'+(process.env.LEARNING_BASE_PORT||4186)+'/';
    const snapshots=new Set(['shelf','ticket','map','hours','layout','program','order']);
    for(const viewport of [{width:390,height:844},{width:692,height:1055},{width:1280,height:752}]) {
      const context=await browser.newContext({viewport,isMobile:true,hasTouch:true});
      const page=await context.newPage(),errors=[];
      page.on('pageerror',e=>errors.push(e.message));
      page.on('response',res=>{if(res.status()>=400 && !res.url().endsWith('favicon.ico')) errors.push(res.url());});
      for(const slug of slugs) {
        await page.goto(url);
        await page.locator('a.guide-jump').click();
        await page.locator('.book.'+slug).click();
        const reader=page.frameLocator('iframe');
        const get=(name)=>reader.getByRole('button',{name,exact:true});
        const units=docs[slug].chapters;
        for(const [i,u] of units.entries()) {
          await reader.getByLabel('목차').selectOption(String(i));
          await reader.getByRole('heading',{name:u.title,exact:true}).waitFor();
          assert.equal(await reader.locator('.examples li').count(),8);
          const m=media[slug][u.id];
          if(m) {
            await get('새 상황 문제 풀기').click();
            if(m.figure) {
              const img=reader.locator('figure img');
              await img.evaluate(async im=>{await im.decode();assertImage(im);function assertImage(im){if(!im.naturalWidth || im.clientWidth>innerWidth) throw Error('image not visible');}});
              assert.equal(await img.getAttribute('alt'),m.alt);
              if(viewport.width===390 && snapshots.delete(m.figure)) {
                await reader.locator('#page').evaluate(node=>node.scrollIntoView({block:'start'}));
                await page.screenshot({path:fileURLToPath(new URL('library-exercise-'+m.figure+'.png',root))});
              }
            }
            if(m.audio) {
              const duration=await reader.locator('audio').evaluate(async a=>{
                if(a.readyState<1) await new Promise((resolve,reject)=>{a.addEventListener('loadedmetadata',resolve,{once:true});a.addEventListener('error',reject,{once:true});});
                await a.play();a.pause();return a.duration;
              });
              assert(duration>1);
            }
            await get(u.transfer.answer).click();
            await reader.getByText('정답',{exact:true}).waitFor();
            await get('본문').click();
          }
          assert(await reader.locator('body').evaluate(b=>b.scrollWidth<=innerWidth));
        }
        await reader.getByLabel('목차').selectOption('0');
        await get('단원 연습 시작').click();
        const wrong=unitTasks(units[0])[0].alternatives[0];
        await get(wrong).click();
        await reader.getByText('다시 짚어 보기',{exact:true}).waitFor();
        await reader.getByLabel('문항 이동').selectOption('8');
        await reader.getByLabel('내 답안').fill(unitTasks(units[0])[8].answer);
        await get('원문과 대조').click();
        await reader.getByText('정답',{exact:true}).waitFor();
        for(const n of [12,16,20]) {
          const task=unitTasks(units[0])[n];
          await reader.getByLabel('문항 이동').selectOption(String(n));
          if(n===20) {
            await reader.getByLabel('내 답안').fill(task.model);
            await get('예시 답안과 채점 기준 보기').click();
            await get('두 기준 모두 충족').click();
          } else {
            if(task.audio) {
              await reader.locator('audio').evaluate(async a=>{await a.play();a.pause();});
              assert.equal(await reader.getByText('듣기 대본 펼치기').count(),0);
            } else assert((await reader.locator('.scene').innerText()).includes(task.passage.slice(0,8)));
            await get(task.answer).click();
            await reader.getByText('정답',{exact:true}).waitFor();
            if(task.audio) assert.equal(await reader.getByText('듣기 대본 펼치기').count(),1);
          }
          assert(await reader.locator('body').evaluate(b=>b.scrollWidth<=innerWidth));
        }
        await reader.getByLabel('문항 이동').selectOption('25');
        await reader.getByLabel('내 답안').fill(units[0].production.model);
        await get('예시 답안과 채점 기준 보기').click();
        await get('두 기준 모두 충족').click();
        await page.reload();
        await reader.getByText('내 평가 · 두 기준 충족',{exact:true}).waitFor();
        await get('종합평가').click();
        for(const u of units) await get(u.exam.answer).click();
        await reader.getByRole('heading',{name:'새 문제 12 / 12'}).waitFor();
        assert.equal(await reader.locator('.result').count(),12);
        await reader.getByText('새 장면 표현 과제 · 두 기준을 모두 충족한 단원 1 / 12 (자가평가)').waitFor();
        await get('종합평가 B로 이동').click();
        for(const u of units) {
          if(u.examB.audio) {
            await reader.locator('audio').evaluate(async a=>{await a.play();a.pause();});
            assert.equal(await reader.getByText('듣기 대본 펼치기').count(),0);
          }
          await get(u.examB.answer).click();
        }
        await reader.getByText('종합평가 B 결과',{exact:true}).waitFor();
        await reader.getByRole('heading',{name:'새 문제 12 / 12'}).waitFor();
        await page.reload();
        await get('종합평가 A로 이동').click();
        await reader.getByText('종합평가 A 결과',{exact:true}).waitFor();
      }
      assert.deepEqual(errors,[]);await context.close();
      console.log('reader',viewport.width,viewport.height,'OK');
    }
    assert.equal(snapshots.size,0);
  } finally {await browser.close();}
}
