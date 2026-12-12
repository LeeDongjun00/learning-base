export function clean(marked) {
  return marked.replace(/\[([^\]]+)\]/, '$1');
}

function shuffled(items,seed) {
  let hash=2166136261;
  for(const c of seed) hash=Math.imul(hash ^ c.charCodeAt(0),16777619);
  for(let i=items.length-1;i>0;i--) {
    hash=(Math.imul(hash,1664525)+1013904223)>>>0;
    const j=Math.floor((hash/4294967296)*(i+1));
    [items[i],items[j]]=[items[j],items[i]];
  }
  return items;
}

// Keep display, grading and clipboard order stable, including after a reload.
export function choices(task,seed) {
  const [slug,id]=seed.split(':');
  const exam=id.startsWith('exam');
  const [unit,index]=id.replace(/^examB?/,'').split('-').map(Number);
  const acrossUnits=exam || index===24;
  const gap=index>=8 && index<12;
  const positions=Array.from({length:acrossUnits?12:gap?4:16},(_,i)=>(i+(acrossUnits?0:unit))%3);
  const key=slug+':'+(exam?id.replace(/\d+$/,''):index===24?'transfer':gap?'gap'+unit:unit);
  const order=shuffled(positions,key);
  const options=shuffled([...task.alternatives],seed);
  options.splice(order[acrossUnits?unit-1:gap?index-8:index>=12?index-4:index],0,task.answer);
  return options;
}

export function unitTasks(unit) {
  const {groups,cases}=unit.practice;
  const tasks=[];
  // Each of the twelve sentences is used once. Space related forms apart.
  for(let round=0;round<3;round++) {
    for(let i=0;i<groups.length;i++) {
      const groupIndex=(i+round)%groups.length;
      const group=groups[groupIndex];
      const row=group.items[(unit.id+groupIndex+round)%3];
      const others=group.items.filter(item=>item!==row);
      const focus=item=>item.marked.match(/\[([^\]]+)\]/)[1];
      const why=clean(row.marked)+'\n'+focus(row)+' · '+row.hint;
      const contrast=others.map(other=>clean(other.marked)+'\n'+focus(other)+' · '+other.hint).join('\n\n');
      if(round===1) {
        tasks.push({type:'pick',label:'문맥 속 뜻',prompt:clean(row.marked)+'\n‘'+focus(row)+'’의 뜻이나 역할은?',
          answer:row.hint,alternatives:others.map(item=>item.hint),why,contrast});
      } else {
        const gap=round===2;
        tasks.push({type:gap?'gap':'pick',label:gap?'표현 직접 쓰기':'문장 완성',
          prompt:row.marked.replace(/\[[^\]]+\]/,'〔　　　〕')+'\n단서 · '+row.hint,
          answer:focus(row),alternatives:others.map(focus),why,contrast});
      }
    }
  }
  for(const [i,scene] of cases.entries()) {
    for(const [j,question] of scene.questions.entries()) {
      tasks.push({type:'pick',label:(scene.audio?'듣기':'자료 읽기')+' '+(i+1)+' · '+(j+1)+'/4',
        passage:scene.passage,schedule:scene.schedule,audio:scene.audio,...question});
    }
  }
  for(const group of groups) {
    tasks.push({type:'write',label:'두 조건으로 표현하기',
      prompt:group.criteria.map((c,i)=>(i+1)+'. '+c).join('\n'),
      model:group.model,criteria:group.criteria.join(' / ')});
  }
  return [...tasks,{type:'pick',label:'새 상황에 적용',...unit.transfer},
    {type:'write',label:'새 장면 표현',...unit.production}];
}
export function normalized(s,lang) {
  return s.normalize('NFKC').toLowerCase().trim().replace(/[’‘]/g,"'").replace(/[.!?。！？]+$/g,'').replace(/\s+/g,lang==='ja'?'':' ').trim();
}
