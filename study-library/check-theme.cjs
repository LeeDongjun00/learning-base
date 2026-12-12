const assert = require('node:assert/strict');
const {chromium} = require('../영어/node_modules/playwright');
const path = require('node:path');

(async () => {
  const browser = await chromium.launch({channel:'msedge', headless:true});
  try {
    const context = await browser.newContext({viewport:{width:390,height:844},colorScheme:'light',isMobile:true});
    const page = await context.newPage();
    const errors=[];
    page.on('pageerror',err=>errors.push(err.message));
    const base='http://127.0.0.1:'+(process.env.LEARNING_BASE_PORT||4186)+'/';
    await page.goto(base);
    const picker=page.getByRole('combobox',{name:'전체 테마'});
    assert.equal(await picker.inputValue(),'system');
    await page.emulateMedia({colorScheme:'dark'});
    await page.waitForFunction(()=>document.documentElement.dataset.theme==='dark');
    await picker.selectOption('light');
    await page.reload();
    assert.equal(await picker.inputValue(),'light');
    assert.equal(await page.locator('html').getAttribute('data-theme'),'light');
    const slugs=await page.locator('.book').evaluateAll(books=>books.map(a=>new URL(a.href).searchParams.get('book')));
    assert.equal(slugs.length,11);
    await picker.selectOption('dark');
    await page.screenshot({path:path.join(__dirname,'library-mobile-dark.png')});
    for(const slug of slugs) {
      await page.locator('.book.'+slug).click();
      const child=page.frameLocator('iframe');
      await child.locator('html.library-embedded[data-theme=dark]').waitFor();
      const guide=await child.locator('#chapter').count();
      if(guide) {
        await child.getByRole('button',{name:'단원 연습 시작'}).click();
        await child.getByLabel('문항 이동').selectOption('25');
        await child.getByLabel('내 답안').fill('내 학습 답안');
      } else if(slug==='engineer') {
        await child.locator('[data-mode="sql"]').click();
        await child.getByRole('button',{name:'정답 보기',exact:true}).click();
      } else {
        await child.getByRole('button',{name:'문제 풀기'}).click();
        await child.getByRole('button',{name:/다음 문제/}).first().waitFor();
      }
      const frame=page.frames().find(f=>f.parentFrame());
      const surface=guide?'article':(slug==='algorithm'?'.panel':(slug==='engineer'?'.card, .panel, body':'.card'));
      const background=async(tone)=> (await frame.waitForFunction(({selector,tone})=>{
        const node=document.querySelector(selector);
        if(!node) return false;
        for(let el=node;el;el=el.parentElement) {
          const color=getComputedStyle(el).backgroundColor;
          if(color.startsWith('rgb(')) {
            const channels=color.match(/\d+/g).map(Number);
            const mean=channels.reduce((sum,n)=>sum+n,0)/3;
            return (tone==='dark' ? mean<110 : mean>175) && color;
          }
        }
        return false;
      },{selector:surface,tone})).jsonValue();
      const dark=await background('dark');
      await picker.selectOption('light');
      await child.locator('html[data-theme=light]').waitFor();
      const light=await background('light');
      assert.notEqual(dark,light,slug+' actual surface must change: '+dark);
      if(guide) assert.equal(await child.getByLabel('내 답안').inputValue(),'내 학습 답안');
      await picker.selectOption('system');
      await child.locator('html[data-theme=dark]').waitFor();
      await page.emulateMedia({colorScheme:'light'});
      await child.locator('html[data-theme=light]').waitFor();
      await picker.selectOption('dark');
      await child.locator('html[data-theme=dark]').waitFor();
      await frame.evaluate(()=>{document.documentElement.dataset.theme='light';});
      await child.locator('html[data-theme=dark]').waitFor();
      if(slug==='travel-ja') {
        await child.getByLabel('목차').selectOption('1');
        await child.getByRole('button',{name:'새 상황 문제 풀기'}).click();
        await child.locator('#page').evaluate(n=>n.scrollIntoView());
        await child.locator('figure img').evaluate(i=>i.decode());
        await page.screenshot({path:path.join(__dirname,'library-exercise-dark.png')});
      }
      await page.getByRole('link',{name:'내 서재'}).click();
      await page.getByText('소장 도서 11권',{exact:true}).waitFor();
      assert.equal(await picker.inputValue(),'dark');
      await page.emulateMedia({colorScheme:'dark'});
      console.log(slug, dark, light);
    }
    const other=await context.newPage();
    await other.goto(base);
    await other.getByRole('combobox',{name:'전체 테마'}).selectOption('light');
    await page.waitForFunction(()=>document.documentElement.dataset.theme==='light');
    await page.reload();
    assert.equal(await picker.inputValue(),'light');
    assert.deepEqual(errors,[]);
  } finally {await browser.close();}
})().catch(err=>{console.error(err);process.exitCode=1;});
