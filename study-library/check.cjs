const { chromium } = require('../영어/node_modules/playwright');
const assert = require('node:assert/strict');
const path = require('node:path');
const fs = require('node:fs');

const readData = name => JSON.parse(fs.readFileSync(path.join(__dirname, 'site', 'books', 'algorithm', 'data', name)));
const manifest = readData('index.json');
for (const entry of [manifest.starter, ...manifest.banks]) {
  const { questions, rounds } = readData(entry.file);
  const ids = new Set(questions.map(question => question.id));
  assert.equal(ids.size, entry.questionCount);
  assert.equal(questions.length, ids.size);
  if (rounds) {
    assert.equal(rounds.length, entry.roundCount);
    assert.deepEqual(rounds.flatMap(round => round.questionIds).sort(), [...ids].sort());
  }
  for (const question of questions) {
    assert(question.answerNumbers.every(number => question.options.some(option => option.number === number)));
  }
}

(async () => {
  const browser = await chromium.launch({ channel: 'msedge', headless: true });
  try {
    const screens = [
      { width: 1280, height: 844, name: 'preview', covers: true, desktop: true },
      { width: 390, height: 844, name: 'mobile' },
      { width: 692, height: 1055, name: 'y700-portrait', covers: true },
      { width: 1105, height: 645, name: 'y700-landscape', covers: true },
      { width: 800, height: 1232, name: 'tab-s11-portrait', covers: true },
      { width: 1280, height: 752, name: 'tab-s11-landscape', covers: true },
    ];
    for (const { width, height, name, covers, desktop } of screens) {
      const page = await browser.newPage({ viewport: { width, height },
        isMobile: !desktop, hasTouch: !desktop, deviceScaleFactor: name === 'mobile' ? 2 : 1 });
      const errors = [];
      page.on('pageerror', error => errors.push(error.message));
      page.on('response', response => {
        if (response.status() >= 400 && !response.url().endsWith('/favicon.ico')) errors.push(response.url());
      });
      await page.goto('http://127.0.0.1:' + (process.env.LEARNING_BASE_PORT || 4186) + '/');
      assert.equal(await page.locator('#book-shortcut').getAttribute('href'), '#civil-heading');
      assert.equal(await page.locator('.book').count(), 11);
      assert.equal(await page.getByRole('region', { name: '9급 공무원' }).getByRole('link').count(), 4);
      assert.equal(await page.getByRole('region', { name: '국가자격시험' }).getByRole('link').count(), 1);
      assert.equal(await page.getByRole('region', { name: '코딩 학습' }).getByRole('link').count(), 1);
      assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
      const books = await page.locator('.book').evaluateAll(links => links.map(link => {
        const { y, height, width, bottom } = link.getBoundingClientRect();
        return { y: Math.round(y), height, width, bottom };
      }));
      assert(books.slice(0,6).every(book => book.bottom <= height));
      if (covers) {
        const rows = [...new Set(books.map(book => book.y))];
        assert.deepEqual(rows.map(y => books.filter(book => book.y === y).length), [4, 2, 3, 2]);
        assert(books.every(book => book.height >= 195 && Math.abs(book.width / book.height - .67) < .01));
      }
      await page.screenshot({ path: path.join(__dirname, 'library-' + name + '.png') });
      for (const slug of ['computer', 'security', 'english', 'korean', 'engineer']) {
        await page.locator('.' + slug).click();
        const cbt = page.frameLocator('iframe');
        if (slug === 'engineer') {
          await cbt.locator('[data-mode="sql"]').click();
          await cbt.getByRole('button', { name: '정답 보기', exact: true }).click();
        } else {
          await cbt.getByRole('button', { name: '문제 풀기' }).click();
          await cbt.getByRole('button', { name: /다음 문제/ }).first().waitFor();
          if (slug === 'english') {
            await cbt.locator('svg[viewBox]').filter({visible:true}).last().waitFor();
            await cbt.locator('[role="status"]').filter({hasText:'시험지 불러오는 중'}).waitFor({state:'hidden'});
            assert.equal(await cbt.getByText('시험지 배치를 불러오지 못했습니다.', {exact:false}).count(), 0);
          }
        }
        await page.getByRole('link', { name: '내 서재' }).click();
        await page.locator('h1').waitFor();
        assert.equal(new URL(await page.locator('#book-shortcut').getAttribute('href')).searchParams.get('book'), slug);
        console.log(name, slug, 'OK');
      }
      await page.locator('.algorithm').click();
      const algorithm = page.frameLocator('iframe');
      await algorithm.getByRole('button', { name: '문제 풀기' }).click();
      await algorithm.getByRole('heading', { name: '경계 점수의 등급' }).waitFor();
      await algorithm.locator('button[data-number="2"]').click();
      await algorithm.getByRole('heading', { name: '정답입니다.' }).waitFor();
      if (name === 'y700-portrait') {
        await page.screenshot({ path: path.join(__dirname, 'library-algorithm.png') });
      }
      await algorithm.getByRole('button', { name: '다음 문제' }).click();
      await algorithm.getByText('입문 문제 · 2 / 24').waitFor();
      await page.getByRole('link', { name: '내 서재' }).click();
      await page.reload();
      await page.getByRole('link', { name: '알고리즘 다시 열기' }).click();
      await algorithm.getByRole('button', { name: '이어서 풀기' }).click();
      await algorithm.getByText('입문 문제 · 2 / 24').waitFor();
      await algorithm.getByRole('button', { name: '이전 문제' }).click();
      await algorithm.getByRole('heading', { name: '정답입니다.' }).waitFor();
      for (const bank of manifest.banks) {
        await algorithm.getByRole('button', { name: '목차' }).click();
        await algorithm.getByLabel('학습 자료').selectOption(bank.file);
        await algorithm.getByLabel('회차').selectOption({ label: '언어별 문법·표준 라이브러리' });
        await algorithm.getByRole('button', { name: '문제 풀기' }).click();
        await algorithm.getByText(bank.label + ' · 1 / 16', { exact: true }).waitFor();
      }
      console.log(name, 'algorithm', 'OK');
      assert.deepEqual(errors, []);
      await page.context().close();
    }
  } finally {
    await browser.close();
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
