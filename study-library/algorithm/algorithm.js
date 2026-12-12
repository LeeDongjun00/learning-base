const ui = Object.fromEntries([...document.querySelectorAll('[id]')].map(node => [node.id, node]));
const storageKey = 'study-library-algorithm-v1';
const banks = new Map();
let sources;
let rounds = [];
let questions = [];
let session;
let history = { lastBank: '', lastRound: '', runs: {} };

try {
  const saved = JSON.parse(localStorage.getItem(storageKey));
  if (saved?.runs) history = saved;
} catch {
  // A malformed or unavailable save leaves the question bank usable.
}

async function readData(filename) {
  const response = await fetch('./data/' + filename);
  if (!response.ok) throw new Error('Missing question bank data');
  return response.json();
}

function make(tag, text, className) {
  const node = document.createElement(tag);
  if (text !== undefined) node.textContent = text;
  if (className) node.className = className;
  return node;
}

function show(section) {
  for (const panel of [ui.picker, ui.study, ui.result]) panel.hidden = panel !== section;
  window.scrollTo(0, 0);
}

function save() {
  history.lastBank = ui.bank.value;
  history.lastRound = ui.round.value;
  history.runs[ui.round.value] = session;
  try {
    localStorage.setItem(storageKey, JSON.stringify(history));
  } catch {
    ui.status.textContent = '이 기기에서 학습 기록을 저장할 수 없습니다.';
    ui.status.hidden = false;
  }
}

function showScope() {
  const round = rounds.find(item => item.id === ui.round.value);
  const previous = history.runs[round.id];
  const count = Object.keys(previous?.answers || {}).length;
  ui.scope.textContent = count ? `${round.questionIds.length}문항 · ${count}문항 풀이` : `${round.questionIds.length}문항`;
  ui.start.textContent = previous ? '이어서 풀기' : '문제 풀기';
  ui.restart.hidden = !previous;
}

async function selectBank(preferredRound) {
  const file = ui.bank.value;
  ui.round.disabled = ui.start.disabled = ui.restart.disabled = true;
  if (!banks.has(file)) banks.set(file, await readData(file));
  if (ui.bank.value !== file) return;
  const data = banks.get(file);
  rounds = data.rounds || [{
    id: data.id, title: data.title, questionIds: data.questions.map(question => question.id),
  }];
  ui.round.replaceChildren(...rounds.map(round => new Option(round.title, round.id)));
  if (rounds.some(round => round.id === preferredRound)) ui.round.value = preferredRound;
  ui.round.disabled = ui.start.disabled = ui.restart.disabled = false;
  showScope();
}

function renderBlocks(target, blocks, phrasing = false) {
  target.classList.add('blocks');
  target.replaceChildren(...blocks.map(block => {
    if (block.kind !== 'code') return make(phrasing ? 'span' : 'p', block.content);
    const pre = make(phrasing ? 'span' : 'pre', undefined, 'code-block');
    pre.append(make('code', block.content));
    return pre;
  }));
}

function begin(fresh) {
  const round = rounds.find(item => item.id === ui.round.value);
  const byId = new Map(banks.get(ui.bank.value).questions.map(question => [question.id, question]));
  questions = round.questionIds.map(id => byId.get(id));
  const previous = fresh ? null : history.runs[round.id];
  const answers = Object.fromEntries(questions.flatMap(question => {
    const answer = previous?.answers?.[question.id];
    return question.options.some(option => option.number === answer) ? [[question.id, answer]] : [];
  }));
  const savedPosition = Number.isInteger(previous?.position) ? previous.position : 0;
  const position = Math.min(questions.length - 1, Math.max(0, savedPosition));
  session = { position, answers };
  save();
  show(ui.study);
  renderQuestion();
}

function renderAnswer(question) {
  const selected = session.answers[question.id];
  const answered = selected !== undefined;
  for (const button of ui.choices.children) {
    const number = Number(button.dataset.number);
    button.setAttribute('aria-pressed', String(number === selected));
    button.setAttribute('aria-disabled', String(answered));
    button.dataset.mark = !answered ? '' : question.answerNumbers.includes(number) ? 'correct' : number === selected ? 'wrong' : '';
  }
  ui.explanation.hidden = !answered;
  if (!answered) return;
  ui.verdict.textContent = question.answerNumbers.includes(selected) ? '정답입니다.' : '오답입니다.';
  ui.answer.textContent = '정답 ' + question.answerNumbers.map(n => n + '번').join(', ');
  window.StudyCopy.mount(ui['copy-answer'], '알고리즘 · ' + ui.bank.selectedOptions[0].text, question, selected);
  renderBlocks(ui.reason, question.explanationBlocks);
}

function renderQuestion() {
  const question = questions[session.position];
  ui.progress.textContent = `${ui.bank.selectedOptions[0].text} · ${session.position + 1} / ${questions.length}`;
  ui.topic.textContent = [question.primaryCategory, question.difficulty && '난이도 ' + question.difficulty].filter(Boolean).join(' · ');
  ui['question-title'].textContent = question.title;
  renderBlocks(ui.prompt, question.questionBlocks);
  ui.choices.replaceChildren(...question.options.map(option => {
    const button = make('button', undefined, 'choice');
    button.type = 'button';
    button.dataset.number = option.number;
    const content = make('span');
    renderBlocks(content, option.blocks, true);
    button.append(make('span', option.number + '번', 'number'), content);
    return button;
  }));
  const source = sources.get(question.sourceId);
  ui.source.hidden = !source;
  if (source) ui.source.textContent = '참고 ' + source.title + (source.problemNumber ? ' #' + source.problemNumber : '');
  renderAnswer(question);
  ui.previous.disabled = session.position === 0;
  ui.next.textContent = session.position === questions.length - 1 ? '결과 보기' : '다음 문제';
  ui['question-title'].focus({ preventScroll: true });
}

function move(position) {
  session.position = position;
  save();
  renderQuestion();
  window.scrollTo(0, 0);
}

function openPicker() {
  showScope();
  show(ui.picker);
  ui.bank.focus();
}

function failure() {
  ui.status.textContent = '문제은행을 불러오지 못했습니다. 서재에서 책을 다시 열어 주세요.';
  ui.status.hidden = false;
}

ui.bank.addEventListener('change', () => selectBank().catch(failure));
ui.round.addEventListener('change', showScope);
ui.start.addEventListener('click', () => begin(false));
ui.restart.addEventListener('click', () => begin(true));
ui.toc.addEventListener('click', openPicker);
ui.finish.addEventListener('click', openPicker);
ui.previous.addEventListener('click', () => move(session.position - 1));
ui.review.addEventListener('click', () => { show(ui.study); move(0); });
ui.choices.addEventListener('click', event => {
  const option = event.target.closest('button[data-number]');
  const question = questions[session.position];
  if (!option || session.answers[question.id] !== undefined) return;
  session.answers[question.id] = Number(option.dataset.number);
  save();
  renderAnswer(question);
});
ui.next.addEventListener('click', () => {
  if (session.position < questions.length - 1) {
    move(session.position + 1);
    return;
  }
  const answered = Object.keys(session.answers).length;
  const correct = questions.filter(question => question.answerNumbers.includes(session.answers[question.id])).length;
  ui.score.textContent = `정답 ${correct} · 오답 ${answered - correct} · 미응답 ${questions.length - answered}`;
  show(ui.result);
  ui['result-title'].focus({ preventScroll: true });
});

(async () => {
  const catalogue = await readData('index.json');
  const references = await readData(catalogue.sourcesFile);
  sources = new Map(references.sources.map(reference => [reference.id, reference]));
  const entries = [{ ...catalogue.starter, label: '입문 문제' }, ...catalogue.banks];
  ui.bank.replaceChildren(...entries.map(bank => new Option(bank.label, bank.file)));
  if (entries.some(bank => bank.file === history.lastBank)) ui.bank.value = history.lastBank;
  await selectBank(history.lastRound);
  ui.status.hidden = true;
  show(ui.picker);
})().catch(failure);
