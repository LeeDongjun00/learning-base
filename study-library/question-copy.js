(() => {
  function richText({content = '', ranges = []}) {
    const chars = Array.from(content);
    const cuts = [...new Set([0, chars.length, ...ranges.flatMap(r => [r.start, r.end])])].sort((a,b) => a-b);
    return cuts.slice(1).map((end,i) => {
      const start = cuts[i];
      const value = chars.slice(start,end).join('');
      const active = ranges.filter(r => r.start <= start && r.end >= end);
      if (active.some(r => r.kind === 'blank')) return value.startsWith('(') ? value : '____';
      return active.some(r => r.kind === 'underline') ? '【' + value + '】' : value;
    }).join('');
  }

  function blockText(block, pictures) {
    switch (block.kind) {
      case 'table':
        return [block.headers, ...block.rows].filter(Boolean).map(row => row.join(' | ')).join('\n');
      case 'outline':
        return [...block.instructions, block.heading, ...block.sections.flatMap(section => [
          section.label + ' ' + section.title,
          ...section.items.map(item => [item.label, item.blankMarker || item.text].filter(Boolean).join(' '))
        ])].join('\n');
      case 'image':
        return '[그림 ' + pictures.push(block) + ' · ' + (block.alt || '원문 그림') + ']';
      case 'code':
        return '~~~' + (block.language || '') + '\n' + block.content + '\n~~~';
      default: {
        const text = block.paragraphs ? block.paragraphs.map(richText).join('\n') : richText(block);
        return [block.instruction, block.label, text].filter(Boolean).join('\n');
      }
    }
  }

  function questionData(subject, q, mine) {
    const pictures = [];
    const blocks = list => (list || []).map(b => blockText(b, pictures)).join('\n');
    const exam = q.examType && (q.examType === 'local' ? '지방직' : '국가직');
    const title = [subject, q.year && q.year + '년', exam, q.paperType && q.paperType + '형',
      q.round && q.round + '회', q.questionNumber + '번', q.title].filter(Boolean).join(' · ');
    const prompt = blocks(q.questionBlocks);
    const options = (q.options || []).map(o => o.number + '. ' +
      (o.pair ? '(A) ' + o.pair[0] + ' / (B) ' + o.pair[1] : blocks(o.blocks)));
    const answer = q.noOfficialAnswer ? '공식 정답 없음' :
      q.answerNumbers ? q.answerNumbers.map(n => n + '번').join(', ') : blocks(q.answerBlocks);
    const notes = q.learning?.choiceExplanations?.map(row => row.choiceNumber + '번 · ' + row.explanation) || [];
    const explanation = [q.learning?.explanation, blocks(q.explanationBlocks), ...notes].filter(Boolean).join('\n');
    return {title, prompt, options, headers:q.choiceHeaders, mine:typeof mine === 'number' ? mine + '번' : mine,
      answer, explanation, pictures};
  }

  function textOf(data) {
    const parts = [data.title, '[문제]\n' + data.prompt];
    if (data.material) parts.push('[자료]\n' + data.material);
    if (data.options?.length) {
      parts.push(['[보기]', data.headers?.join(' | '), ...data.options].filter(Boolean).join('\n'));
    }
    parts.push('[내 답] ' + (data.mine?.trim() || '미응답'));
    if (data.answer) parts.push((data.model ? '[예시 답안] ' : '[정답] ') + data.answer);
    if (data.explanation) parts.push((data.model ? '[채점 기준]\n' : '[해설]\n') + data.explanation);
    if (data.pictures?.length) parts.push('그림이 표시되지 않으면 원문 그림을 첨부해 주세요.');
    parts.push(data.model ? '내 표현을 채점 기준에 맞춰 검토하고, 더 자연스러운 표현과 이유를 알려 주세요.' :
      '이 문제를 단계별로 풀어 주세요. 정답의 근거와 헷갈리기 쉬운 부분도 설명해 주세요.');
    return parts.join('\n\n');
  }

  function richClipboard(text, pictures) {
    const box = document.createElement('div');
    const pre = document.createElement('pre');
    pre.textContent = text;
    box.append(pre);
    for (const [i, picture] of pictures.entries()) {
      const image = document.createElement('img');
      if (picture.offlineSrc?.startsWith('data:image/')) image.src = picture.offlineSrc;
      else {
        const file = picture.localPath?.split('/').pop();
        const original = [...document.images].find(img => img.src.split('/').pop() === file);
        if (!original?.naturalWidth) continue;
        const canvas = document.createElement('canvas');
        canvas.width = original.naturalWidth;
        canvas.height = original.naturalHeight;
        canvas.getContext('2d').drawImage(original, 0, 0);
        image.src = canvas.toDataURL();
      }
      image.alt = '그림 ' + (i+1);
      box.append(document.createTextNode(image.alt), image);
    }
    return box.innerHTML;
  }

  async function write(text, pictures) {
    let html = '';
    if (pictures?.length) {
      try { html = richClipboard(text, pictures); } catch { /* Keep plain text available. */ }
    }
    if (window.LibraryClipboard?.copy(text, html)) return;
    if (html && window.ClipboardItem && navigator.clipboard?.write) {
      try {
        await navigator.clipboard.write([new ClipboardItem({
          'text/plain':new Blob([text], {type:'text/plain'}),
          'text/html':new Blob([html], {type:'text/html'})
        })]);
        return;
      } catch { /* Some destinations accept only plain text. */ }
    }
    if (navigator.clipboard?.writeText) {
      try { await navigator.clipboard.writeText(text); return; } catch { /* Try legacy WebViews. */ }
    }
    const field = document.createElement('textarea');
    field.readOnly = true;
    field.style.cssText = 'position:fixed;top:0;left:-9999px';
    field.value = text;
    document.body.append(field);
    try {
      field.select();
      if (!document.execCommand('copy')) throw Error('clipboard unavailable');
    } finally { field.remove(); }
  }

  function panel(getData) {
    const group = document.createElement('div');
    group.className = 'question-copy';
    group.style.marginBlock = '10px';
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'btn btn-soft button';
    button.style.cssText = 'min-height:44px;width:100%;font-size:14px;font-weight:650';
    button.textContent = '문제·정답 복사';
    const status = document.createElement('div');
    status.setAttribute('role','status');
    status.style.fontSize = '13px';
    button.onclick = async () => {
      const data = getData();
      const text = textOf(data);
      status.replaceChildren();
      try {
        await write(text, data.pictures);
        status.textContent = data.pictures?.length ? '복사했습니다. 붙여넣을 곳에서 그림도 확인하세요.' : '복사했습니다.';
      } catch {
        const field = document.createElement('textarea');
        field.setAttribute('aria-label','복사할 문제와 정답');
        field.readOnly = true;
        field.style.cssText = 'width:100%;min-height:9em;color:inherit;background:transparent';
        field.value = text;
        status.append('자동 복사가 차단됐습니다. 아래 내용을 길게 눌러 복사하세요.', field);
        field.focus();
        field.select();
      }
    };
    group.append(button,status);
    return group;
  }

  function mount(node, subject, question, mine) {
    if (!node) return;
    node.replaceChildren(panel(() => questionData(subject, question, typeof mine === 'function' ? mine() : mine)));
  }

  window.StudyCopy = {mount, panel};
})();
