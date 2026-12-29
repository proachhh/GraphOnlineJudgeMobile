// Run against a production build with Playwright. No external requests or real submissions.
const { chromium } = require(process.env.PLAYWRIGHT_PATH || 'playwright')
const assert = require('node:assert/strict')
const path = require('node:path')
const dist = path.resolve(process.argv[2] || 'dist')
async function run (browser, scenario) {
  const quick = scenario === 'quick'
  const timer = scenario === 'timer'
  const width = quick ? 320 : 390
  const page = await browser.newPage({ viewport:{width,height:844}, isMobile:true, hasTouch:true })
  page.setDefaultTimeout(13000)
  const owner = quick ? null : 5
  const errors = []
  const posts = []
  const items = ['两数之和','合并有序数组'].map((title,i) => ({
    title,id:11+i,_id:String(1001+i),difficulty:'Low',tags:['数组'],wrong:!i,mastered:false,
    my_status:i ? 0 : -1, favorite:false,recent:'2026-11-01',languages:['Python3'],description:'给定一个整数数组。',
    samples:[{input:'1 1',output:'2'}],time_limit:1000,memory_limit:128
  }))
  const questions = [
    {id:15,score:5,content:'选择一个答案',question_type:'choice',choices:[{key:'A',text:'第一项'},{key:'B',text:'第二项'}]},
    {id:16,score:5,content:'编写程序',question_type:'code',problem_detail:items[0]}
  ]
  const paper = {id:8,title:'数组基础练习',topic:'数据结构',question_count:2,time_limit:30,questions}
  const q = s => page.locator(s)
  const open = async p => { await page.goto('http://localhost'+p) }
  const shot = async name => {
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth))
    if (process.env.PREVIEW_DIR) await page.screenshot({path:path.join(process.env.PREVIEW_DIR,name+'.png')})
  }
  const handIn = async () => {
    await q('.hand-in').click()
    await q('.van-dialog__confirm').click()
    await q('.summary h2').waitFor()
    await q('.van-dialog').waitFor({state:'hidden'})
  }
  const next = () => q('.room footer button').nth(1).click()
  page.on('pageerror',e => errors.push(e.stack))
  await page.route('**/*', route => {
    const req = route.request()
    const {pathname:url,searchParams:params} = new URL(req.url())
    const raw = json => route.fulfill({json})
    const ok = data => raw({error:null,data})
    if (!url.startsWith('/api/')) return route.fulfill({path:path.join(dist,url.startsWith('/assets/')?url.slice(1):'index.html')})
    switch (url) {
      case '/api/profile': return ok(owner ? {user:{id:owner,username:'student'},school_enabled:true} : null)
      case '/api/problem': return ok(params.has('problem_id') ? items.find(p=>p._id===params.get('problem_id')) : {results:items,total:items.length})
      case '/api/exercise/practice/': return ok({owner,items,date:'2026-12-01',daily:11})
      case '/api/exercise/practice/mark/': {
        const {problem_id,field,value} = req.postDataJSON()
        const item = items.find(p=>p.id===problem_id)
        item[field] = value
        return ok({favorite:item.favorite,mastered:item.mastered})
      }
      case '/api/exercise/sets/': return ok([{...paper,latest_submission_id:99,wrong_count:1}])
      case '/api/exercise/sets/8/': return raw(paper)
      case '/api/exercise/sets/8/start/': return raw({submission_id:99,exercise_set:paper,questions,time_limit:30,
        create_time:new Date(Date.now()-(timer?1801000:0)).toISOString()})
      case '/api/exercise/sets/8/submit/':
        posts.push(req.postDataJSON())
        return raw({submission_id:99})
      case '/api/exercise/submissions/99/report/':
        return raw({exercise_set:paper,questions:questions.map(q=>({...q,is_correct:q.id===15,answer_score:q.id===15?5:0})),total_score:5,show_score:!timer,status:'graded'})
      default: return ok(null)
    }
  })
  try {
    if (scenario==='catalog') {
      await open('/problems')
      await q('.daily').waitFor()
      await shot('practice')
      await q('.shortcuts a[href="/practice/topics"]').click()
      await q('.topic-grid a').click()
      await q('.problem-row').first().click()
      await q('.study-tools button[aria-pressed]').click()
      await q('.study-tools button[aria-pressed="true"]').waitFor()
      await q('.study-tools div button').last().click()
      await q('.study-tools').filter({hasText:'2/2'}).waitFor()
      await open('/problems')
      await q('.continue').filter({hasText:items[1].title}).waitFor()
      await open('/practice/favorites')
      await q('.row .hub-action').click()
      await q('.row').waitFor({state:'detached'})
      assert.equal(items[0].favorite,false)
      await open('/practice/wrong')
      await q('.row .hub-action').click()
      await q('.row').waitFor({state:'detached'})
      await q('.van-tab').last().click()
      await q('.row').waitFor()
      assert.equal(items[0].mastered,true)
    } else if (scenario==='review') {
      await open('/practice/wrong')
      await q('.drills a').first().click()
      await q('.review:visible').first().waitFor()
      assert.equal(await q('.review:visible').count(),1)
      await q('.room > .hub-action').first().click()
      assert.equal(await q('.review:visible').count(),2)
      assert.equal(posts.length,0)
    } else if (quick) {
      await open('/exercise')
      await q('.quizzes a').first().click()
      await q('.answer label').first().click()
      await next()
      await q('.answer label').first().click()
      await q('.answer label').nth(1).click()
      await page.reload()
      await q('.answer .selected').nth(1).waitFor()
      await shot('quiz')
      await next()
      await q('.answer label').first().click()
      await next()
      await q('.answer input[type=text]').fill('11')
      await handIn()
      assert.equal(await q('.summary h2').innerText(),'3 / 4')
      await shot('review')
      await open('/practice/wrong')
      await q('.drills a').first().click()
      await q('.answer input[type=text]').fill('12')
      await handIn()
      assert.equal(await q('.summary h2').innerText(),'1 / 1')
      assert.equal(posts.length,0)
    } else {
      await open('/exercise')
      await q('article a').first().waitFor()
      if (!timer) await shot('sets')
      await q('article a').first().click()
      await q('.begin').click()
      if (timer) {
        await q('.summary h2').waitFor()
        assert.doesNotMatch(await q('.summary h2').innerText(),/10/)
      } else {
        await q('.answer label').first().click()
        await next()
        await q('.edit-code').click()
        await q('.cm-content').fill('print(2)')
        await q('.studio .send').click()
        await page.reload()
        await q('.begin').click()
        await q('.edit-code').waitFor()
        await handIn()
        assert.equal(await q('.summary h2').innerText(),'5 / 10')
        assert.deepEqual(posts[0].answers,[{question_id:15,answer:'A'},{question_id:16,language:'Python3',answer:'print(2)'}])
      }
      assert.equal(posts.length,1)
      assert.equal(posts[0].submission_id,99)
    }
    assert.deepEqual(errors,[])
    console.log('PASS',scenario)
  } catch (err) {
    console.error(scenario,errors,(await q('body').innerText()).slice(0,250),err)
    process.exitCode = 1
  } finally { await page.close() }
}
;(async () => {
  const browser = await chromium.launch({executablePath:process.env.CHROME_PATH,headless:true})
  try { await Promise.all(['catalog','quick','published','timer','review'].map(s=>run(browser,s))) }
  finally { await browser.close() }
})().catch(e => { console.error(e); process.exitCode=1 })
