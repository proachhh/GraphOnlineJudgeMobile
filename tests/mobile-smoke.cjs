// Run after vite build with Playwright available. All HTTP calls are intercepted locally.
const { chromium } = require(process.env.PLAYWRIGHT_PATH || 'playwright')
const assert = require('node:assert/strict')
const path = require('node:path')
const dist = path.resolve(process.argv[2] || 'dist')
const origin = 'http://localhost'
const problem = {
  id: 99, _id: '1', title: 'A + B', languages: ['C', 'Python3'], difficulty: 'Low',
  hint: '<p>**样例说明**根据数学知识有 $ 1 + 2 = 3 $。</p><pre>$literal$</pre>',
  description: '给定 $a$ 和 $b$。', time_limit: 1000, memory_limit: 128
}
const contest = {
  id: 8, title: '春季赛', rule_type: 'ACM', status: '0', contest_type: 'Public',
  real_time_rank: true, created_by: { id: 102 }
}

async function run (browser, scenario) {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true })
  page.setDefaultTimeout(6500)
  const errors = []
  let owner = scenario === 'guest' ? null : 5
  let school = true
  let solved = 4
  let profileRequests = 0
  const teacher = scenario === 'teacher'
  const hub = ['guest','student','teacher'].includes(scenario)
  let register = true
  let captcha = 0
  let rankings = 0
  let polls = 0
  let listPolls = 0
  let selected
  let registrations = 0
  let rankMode = 'ACM'
  let unlocked = false
  const q = s => page.locator(s)
  const open = async url => {
    await page.goto(origin + url)
    await q('#app').waitFor()
  }
  page.on('pageerror', e => errors.push(e.stack))
  await page.route('**/*', async route => {
    const req = route.request()
    const { pathname: url, searchParams: params } = new URL(req.url())
    const ok = data => route.fulfill({ json: { error: null, data } })
    const fail = data => route.fulfill({ json: { error: 'error', data } })
    if (!url.startsWith('/api/')) {
      const file = url.startsWith('/assets/') ? url.slice(1) : 'index.html'
      return route.fulfill({ path: path.join(dist, file) })
    }
    switch (url) {
      case '/api/profile':
        profileRequests++
        return ok(owner ? {
          user: { id: owner, username: teacher ? 'teacher' : 'student' },
          school_enabled: school, submission_number: 12, accepted_number: solved
        } : null)
      case '/api/announcement': return ok({ results: [{ id: 1, title: '测试通知', content: '公告正文' }] })
      case '/api/knowledge-universe/': return route.fulfill({ json: { nodes: [
        { name: 'DFS', problemCount: 3, attempted: owner ? 2 : 0, mastery: owner ? 0.5 : 0 },
        { name: 'C++', problemCount: 2 }
      ] } })
      case '/api/topic-problems/': return route.fulfill({ json: { problems: [] } })
      case '/api/topic-neighbors/': return route.fulfill({ json: { prerequisites: ['递归'], related: [] } })
      case '/api/user_rank': return ok({ results: [{ user: { username: 'student' }}] })
      case '/api/learning-stats/': return route.fulfill({ json: { beat_percent: 25 } })
      case '/api/school/class/detail/':
      case '/api/school/class/':
        if (!owner || !school) errors.push('unauthorized school request')
        const group = { id: 1, role: teacher ? 'teacher' : 'student', name: '软件工程', teacher: 'teacher', status: 'active', membership_status: 'active',
          is_manager: teacher, can_review: teacher, pending_count: 2, member_count: 18 }
        return ok(url.includes('detail') ? group : [group])
      case '/api/school/exam/':
        if (!owner || !school || req.method() !== 'GET') errors.push('unexpected exam request')
        return ok([
          { id: 1, exam_type: 'exam', phase: 'running', title: '期中考试', end_time: '2026-12-20 12:00:00', can_enter: !teacher, visible: true },
          { id: 2, exam_type: 'homework', phase: 'published', title: '周末作业', start_time: '2026-12-21 09:00:00' },
          { id: 3, exam_type: 'homework', phase: 'ended', title: '历史作业', finished: true }
        ])
      case '/api/website': return ok({ allow_register: register })
      case '/api/captcha':
        captcha++
        return ok('data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///ywAAAAAAQABAAACAUwAOw==')
      case '/api/register':
        registrations++
        return req.postDataJSON().captcha === 'good' ? ok('Succeeded') : fail('验证码错误')
      case '/api/login':
        if (req.postDataJSON().tfa_code !== '123456') return fail('tfa_required')
        owner = 5
        return ok('Succeeded')
      case '/api/problem':
        if (hub && !params.has('problem_id')) return ok({ results: Array.from({ length: 7 }, (_, i) => ({
          ...problem, _id: String(i), title: '练习' + i, tags: i === 4 ? ['DFS'] : [],
          my_status: owner && i === 0 ? 0 : owner && i === 3 ? -1 : null
        })) })
        return ok(params.has('problem_id') ? problem : { results: [problem] })
      case '/api/contests':
        selected = params.get('status')
        return ok({ results: [contest, { ...contest, id: 9, status: '1' }] })
      case '/api/contest': return ok({
        ...contest, rule_type: rankMode, real_time_rank: rankMode !== 'OI',
        contest_type: scenario === 'links' ? 'Password Protected' : 'Public'
      })
      case '/api/contest/access': return ok({ access: unlocked })
      case '/api/contest/password':
        unlocked = req.postDataJSON().password === 'example'
        return unlocked ? ok(true) : fail('Wrong password')
      case '/api/contest/problem':
        if (scenario === 'links' && !unlocked) errors.push('Requested problems before authorization')
        return ok([problem, { ...problem, id: 100, _id: '2' }])
      case '/api/contest_rank':
        rankings++
        if (params.get('contest_id') !== '8') errors.push('wrong contest')
        return ok({ total: 1, results: [{ user: { username: 'student' }, accepted_number: 4 }] })
      case '/api/submission':
        if (req.method() === 'POST') return ok({ submission_id: 'abc' })
        return ok({ id: 'abc', result: [6, 7, 0][Math.min(polls++, 2)], language: 'C', problem: 99 })
      case '/api/submissions':
        if (params.get('myself') !== '1') errors.push('unscoped submissions')
        return ok({ total: 1, results: [{ id: 'abc', problem: '1', result: listPolls++ ? -1 : 6 }] })
      default: errors.push(url); return ok(null)
    }
  })
  const editor = q('.code-field textarea')
  try {
    if (hub) {
      await open('/forum/12')
      await q('.pick').first().waitFor()
      await q('.hero h2').waitFor()
      assert.equal(profileRequests, 1)
      assert.equal(new URL(page.url()).pathname, '/')
      assert.deepEqual(await q('.mobile-tabs a').allTextContents().then(t => t.map(v => v.trim())), ['首页','练习','AI 助手','班级','我的'])
      assert.equal(await q('.pick').count(), 3)
      if (!owner) {
        await page.getByText('查看全部').click()
        await q('.sheet input').fill('C++')
        await q('.sheet .van-cell__title').getByText('C++').click()
        await q('.info-name').getByText('C++').waitFor()
        await page.goBack()
        await q('button.notice').click()
        await q('.van-collapse-item__title').click()
        await page.getByText('公告正文').waitFor()
        await q('.van-popup__close-icon:visible').click()
        await q('.topics .topic').first().click()
        await page.getByText('关联知识').click()
        await page.getByText('递归').click()
        await q('.info-name').getByText('递归').waitFor()
        await open('/user')
        await q('.account-links a[href^="/register"]').waitFor()
        assert.doesNotMatch(await q('body').innerText(), /社区|我的提交/)
        await q('a[href="/class"]').click()
        await q('.van-empty a').click()
        await page.waitForURL('**/login?*')
        assert.equal(new URL(page.url()).searchParams.get('next'), '/class')
        await open('/problems')
        await q('.practice-switch a[href="/contests"]').click()
        await q('.contest-card').first().waitFor()
        assert.equal((await q('.mobile-tabs a.active').innerText()).trim(), '练习')
        await page.setViewportSize({ width: 320, height: 630 })
        await page.evaluate(() => localStorage.setItem('ojm_language', 'en-US'))
        await open('/')
        await page.getByText('Practice picks').waitFor()
        await q('.pick').first().waitFor()
        assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), 320)
        await page.getByText('Shuffle').click()
        await q('.mobile-tabs a[href="/ai-chat"]').click()
        await q('.input-bar').waitFor()
        assert.ok(await page.evaluate(() => document.querySelector('.input-row').getBoundingClientRect().bottom <= document.querySelector('.assistant').getBoundingClientRect().top))
      } else {
        await q('a.notice').waitFor()
        assert.match(await q('a.notice').innerText(), teacher ? /2 人待审核/ : /期中考试/)
        await page.getByText('薄弱知识点').waitFor()
        assert.match(await q('.pick').first().innerText(), /再试一次/)
        assert.match(await q('.pick').nth(1).innerText(), /巩固DFS/)
        await page.getByText('换一批').click()
        assert.doesNotMatch(await q('.hub-page').innerText(), /练习0|再试一次/)
        await q('a.notice').click()
        await page.getByText('期中考试').waitFor()
        await page.getByText('历史作业').waitFor()
        assert.equal(new URL(page.url()).pathname, '/class/1')
        if (teacher) await page.getByText(/成员 · 2/).waitFor()
        await q('.mobile-tabs a[href="/user"]').click()
        await page.getByText('学习画像').click()
        await q('.profile-popup .beat-tip').waitFor()
        solved = 5
        await q('.van-popup__close-icon:visible').click()
        await q('.mobile-tabs a[href="/"]').click()
        await page.getByText('通过 5 题 · 提交 12 次').waitFor()
        await q('a.notice').waitFor()
        school = false
        await open('/class')
        await page.getByText(/尚未开放/).waitFor()
      }
    } else if (scenario === 'auth') {
      owner = null
      await open('/register?next=/problem/1')
      await q('.captcha img').waitFor()
      await q('.captcha').click()
      await q('.captcha img').waitFor()
      assert.equal(captcha, 2)
      for (const [name, value] of Object.entries({username: 'student', password: 'pass123', confirm: 'pass123', email: 'demo@example.org', captcha: 'bad'})) {
        await q('input[name=' + name + ']').fill(value)
      }
      await q('.login-btn').click()
      assert.equal(registrations, 0)
      await q('.van-checkbox').click()
      await q('.login-btn').click()
      await page.waitForFunction(() => document.querySelector('input[name=captcha]').value === '')
      assert.equal(captcha, 3)
      await q('input[name=captcha]').fill('good')
      await q('.login-btn').click()
      await page.waitForURL('**/login?*')
      await q('.auth-form:visible input[name=username]').last().fill('student')
      await q('.auth-form:visible input[name=password]').last().fill('pass123')
      await q('.login-btn').last().click()
      await q('input[name=tfa_code]').fill('123456')
      await q('.login-btn').last().click()
      await q('.problem-title').waitFor()
      assert.equal(registrations, 2)
      register = false
      await open('/register')
      await q('.notice').waitFor()
      assert.equal(await q('form').count(), 0)
    } else if (scenario === 'practice') {
      await open('/problem/1')
      await q('.problem-title').waitFor()
      assert.equal(await q('.markdown-body strong').innerText(), '样例说明')
      assert.equal(await q('.markdown-body .katex').count(), 3)
      assert.equal(await q('.markdown-body pre').innerText(), '$literal$')
      await q('.bottom-bar button').click()
      await editor.fill('int main(){}')
      await q('.van-popup__close-icon:visible').click()
      await q('.bottom-bar button').click()
      assert.equal(await editor.inputValue(), 'int main(){}')
      await q('.submit-popup input').click()
      await q('.van-picker-column__item').filter({hasText:'Python3'}).click()
      await q('.van-picker__confirm').click()
      assert.equal(await editor.inputValue(), '')
      await editor.fill('print(2)')
      await page.reload()
      await q('.bottom-bar button').click()
      assert.equal(await editor.inputValue(), 'print(2)')
      owner = 6
      await page.reload()
      await q('.bottom-bar button').click()
      assert.equal(await editor.inputValue(), '')
      await editor.fill('int main(){}')
      await q('.popup-actions button').click()
      await q('.status-alert.status-ac').waitFor()
      await page.waitForTimeout(1700)
      assert.equal(polls, 3)
    } else if (scenario === 'contest') {
      await open('/contests')
      await q('.contest-card').first().waitFor()
      assert.match(await q('.contest-card').first().innerText(), /进行中/)
      assert.match(await q('.contest-card').last().innerText(), /即将开始/)
      for (const [i,status] of [[1,'0'],[2,'1'],[3,'-1']]) {
        await q('.van-tab').nth(i).click()
        await page.waitForTimeout(350)
        assert.equal(selected, status)
      }
      await open('/contest/8')
      await q('.bottom-bar button').click()
      await q('.rank-row').waitFor()
      assert.match(await q('.rank-row').innerText(), /4 AC/)
      assert.equal(rankings, 1)
      await q('.van-popup__close-icon:visible').click()
      for (const i of [0, 1, 0]) {
        await q('.section .van-cell').nth(i).click()
        await q('.pp-actions button').click()
        if (i === 0 && await editor.inputValue() === '') await editor.fill('contest code')
        assert.equal(await editor.inputValue(), i === 0 ? 'contest code' : '')
        await q('.van-popup__close-icon:visible').last().click()
      }
      rankMode = 'OI'
      await page.reload()
      await q('.bottom-bar button').waitFor()
      assert.ok(await q('.bottom-bar button').isDisabled())
      assert.equal(rankings, 1)
    } else if (scenario === 'links') {
      await open('/problem')
      await q('.problem-card').first().waitFor()
      await open('/exercise')
      await q('.van-empty').waitFor()
      assert.match(await q('body').innerText(), /电脑/)
      await open('/contest/8/problem/2/')
      await q('input[type=password]').fill('example')
      await q('form button').click()
      await q('.pp-id').waitFor()
      assert.equal(await q('.pp-id').innerText(), '#2')
      await open('/status/abc/')
      await q('.status-pending').waitFor()
    } else if (scenario === 'poll') {
      await open('/submissions')
      await q('.submission-cell .status-wa').waitFor()
      assert.equal(listPolls, 2)
      await open('/submission/abc')
      await q('.status-pending').waitFor()
      await page.evaluate(() => document.querySelector('#app').__vue__.$router.push('/problems').then(() => true))
      await page.waitForTimeout(2200)
      assert.equal(polls, 1)
    }
    assert.deepEqual(errors, [])
    console.log('PASS',scenario)
  } catch (error) {
    console.error(scenario,errors, (await q('body').innerText()).slice(0,180), error)
    process.exitCode = 1
  } finally { await page.close() }
}

;(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH, headless: true })
  try { await Promise.all(['auth','practice','contest','poll','links','guest','student','teacher'].map(s => run(browser,s))) }
  finally { await browser.close() }
})().catch(e => { console.error(e); process.exitCode = 1 })
