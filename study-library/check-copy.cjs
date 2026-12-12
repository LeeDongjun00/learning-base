const assert = require('node:assert/strict');
const { chromium } = require('../영어/node_modules/playwright');
const path = require('node:path');

(async () => {
  const browser = await chromium.launch({ channel: 'msedge', headless: true });
  try {
    const page = await browser.newPage({ viewport: { width:390, height:844 }, isMobile:true, hasTouch:true });
    const errors = [];
    page.on('pageerror',e=>errors.push(e.message));
    page.setDefaultTimeout(9000);
    await page.addInitScript(() => {
      // Capture only the app's own payload, leaving the desktop clipboard alone.
      window.LibraryClipboard = { copy(text,html) { window.copied = {text,html}; return true; } };
    });
    const url = 'http://127.0.0.1:'+(process.env.LEARNING_BASE_PORT || 4186)+'/';
    await page.goto(url);
    const slugs = await page.locator('.book').evaluateAll(nodes => nodes.map(a => new URL(a.href).searchParams.get('book')));
    assert.equal(slugs.length,11);
    const reader = page.frameLocator('iframe');
    const button = name => reader.getByRole('button',{name,exact:true});
    const copyButton = button('문제·정답 복사');
    async function copy(index=0) {
      await copyButton.nth(index).click();
      const text = await reader.locator('html').evaluate(() => window.copied.text);
      assert(text.includes('[문제]') && text.includes('[내 답]') && (text.includes('[정답]') || text.includes('[예시 답안]')));
      assert(!text.includes('[object Object]'));
      return text;
    }
    for (const slug of slugs) {
      await page.locator('.book.'+slug).click();
      if (slug==='engineer') {
        await reader.locator('[data-mode="sql"]').click();
        await reader.locator('#draft').fill('SQL 테스트 42');
        await reader.locator('#memo').fill('개인 메모 비공개');
        await button('정답 보기').click();
        const text = await copy();
        assert(text.includes('SQL 테스트 42') && !text.includes('개인 메모 비공개'));
      } else if (slug==='algorithm') {
        await button('문제 풀기').click();
        await reader.locator('button[data-number="2"]').click();
        const text=await copy();
        assert(text.includes('grades.append') && text.includes('[내 답] 2번') && text.includes('[정답] 2번') && text.includes('[해설]'));
        await button('다음 문제').click();
        assert.equal(await copyButton.count(),0);
        await reader.locator('button[data-number="1"]').click();
        const next=await copy();
        assert(!next.includes('grades.append') && next.includes('[내 답] 1번') && next.includes('[정답] 4번'));
      } else if (['computer','security','english','korean'].includes(slug)) {
        await button('문제 풀기').click();
        await button('정답 보기').click();
        const text = await copy();
        assert(text.includes('[보기]') && text.includes('[내 답] 미응답') && text.includes('4. '));
        await button('다음 문제').click();
        await button('정답 보기').click();
        assert.notEqual(await copy(),text);
      } else {
        await button('단원 연습 시작').click();
        await reader.locator('.choices button').first().click();
        assert((await copy()).includes('[내 답] 1번'));
        await reader.getByLabel('문항 이동').selectOption('8');
        await reader.getByLabel('내 답안').fill('연습용 오답');
        await button('원문과 대조').click();
        assert((await copy()).includes('[내 답] 연습용 오답'));
        await reader.getByLabel('문항 이동').selectOption('12');
        await reader.locator('.choices button').first().click();
        const passage=await copy();
        if(slug==='toeic') assert(passage.includes('A man in an apron'));
        else assert(passage.includes((await reader.locator('.scene p').innerText()).slice(0,8)));
        await reader.getByLabel('문항 이동').selectOption('25');
        await reader.getByLabel('내 답안').fill('직접 쓴 문장');
        await button('예시 답안과 채점 기준 보기').click();
        const sample=await copy();
        assert(sample.includes('직접 쓴 문장') && sample.includes('[채점 기준]') && sample.includes('[예시 답안]'));
        if (slug==='toeic') {
          await reader.getByLabel('목차').selectOption('4');
          await button('새 상황 문제 풀기').click();
          await reader.locator('.choices button').first().click();
          const listening=await copy();
          assert(listening.includes('Design Lab 10:00 Cedar') && listening.includes('thirty minutes later'));
          await copyButton.scrollIntoViewIfNeeded();
          await page.screenshot({path:path.join(__dirname,'library-copy.png')});
        }
        await button('종합평가').click();
        assert.equal(await copyButton.count(),0);
        for(let i=0;i<12;i++) await reader.locator('.choices button').first().click();
        assert.equal(await copyButton.count(),12);
        assert((await copy(3)).includes('종합평가 A 4'));
        await button('종합평가 B로 이동').click();
        assert.equal(await copyButton.count(),0);
        for(let i=0;i<12;i++) await reader.locator('.choices button').first().click();
        assert((await copy(3)).includes('종합평가 B 4'));
        if(slug==='toeic') assert((await copy(3)).includes('rear gate'));
      }
      console.log(slug,'OK');
      await page.getByRole('link',{name:'내 서재'}).click();
    }
    assert.deepEqual(errors,[]);
  } finally { await browser.close(); }
})().catch(error=>{console.error(error);process.exitCode=1;});
