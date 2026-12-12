// Run after opening the installed shortcut. Never write to the learner's Edge profile.
const assert = require('node:assert/strict');
const { chromium } = require('../../영어/node_modules/playwright');

(async () => {
  const browser = await chromium.launch({channel:'msedge',headless:true});
  try {
    const page = await browser.newPage({viewport:{width:1280,height:800}});
    page.setDefaultTimeout(12000);
    const root = 'http://127.0.0.1:43871/';
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    const res = await page.goto(root);
    assert.equal(res.headers()['x-study-library'],'1');
    const books = await page.locator('.book').evaluateAll(links =>
      links.map(link => new URL(link.href).searchParams.get('book')));
    assert.equal(new Set(books).size,11);
    await page.getByRole('combobox',{name:'전체 테마'}).selectOption('dark');
    for (const slug of books) {
      await page.locator('.book.'+slug).click();
      const doc = page.frameLocator('iframe');
      await doc.locator('html[data-theme=dark]').waitFor();
      if (['computer','english','security','korean'].includes(slug)) {
        await doc.getByRole('button',{name:'문제 풀기'}).click();
        await doc.getByRole('button',{name:/다음 문제/}).first().waitFor();
      } else if (slug==='engineer') {
        await doc.locator('[data-mode="sql"]').click();
        await doc.getByRole('button',{name:'정답 보기',exact:true}).click();
      } else if (slug==='algorithm') {
        await doc.getByRole('button',{name:'문제 풀기'}).click();
        await doc.locator('button[data-number="2"]').click();
      } else {
        await doc.getByText(/336문항/).first().waitFor();
        assert.equal(await doc.locator('.examples li').count(),8);
        await doc.getByRole('button',{name:'단원 연습 시작'}).click();
        await doc.getByLabel('문항 이동').selectOption('12');
        if (slug==='toeic') {
          await doc.locator('audio').evaluate(async audio=>{await audio.play();audio.pause();});
        }
        await doc.locator('.choices button').first().click();
        await doc.getByRole('button',{name:'문제·정답 복사'}).waitFor();
      }
      console.log(slug,'OK');
      await page.getByRole('link',{name:'내 서재'}).click();
      await page.locator('#library').waitFor();
    }
    assert.deepEqual(errors,[]);
  } finally {await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
