// Test a production build locally. Intercept all requests, including exam writes.
const { chromium } = require(process.env.PLAYWRIGHT_PATH || 'playwright')
const assert = require('node:assert/strict')
const path = require('node:path')
const dist = path.resolve(process.argv[2] || 'dist')
const q1 = { id: -1, title: '选择题', bank_question: true, problem_type: 'choice', languages: ['answer'],
  description: '下列哪种数据结构满足先进先出原则？', choices: ['栈','队列','树','图'].map((text,i) => ({ key: 'ABCD'[i], text })) }
const q2 = { id: 2, title: '两数之和', description: '求 $a+b$ 的值。', languages: ['C','Python3'], template: { C: 'int main(){}' } }
const q3 = { ...q1, id: -3, title: '简答题', problem_type: 'short_answer', choices: [], description: '说明栈的特点。' }

async function run (browser, scenario) {
  const page = await browser.newPage({ viewport: { width: scenario === 'join' ? 320 : 390, height: 844 }, isMobile: true, hasTouch: true })
  page.setDefaultTimeout(8000)
  const teacher = scenario === 'teacher'
  const assistant = scenario === 'assistant'
  const admin = scenario === 'admin'
  const grant = { id: 7, class_id: 16, teacher: 'demo', name: '算法设计', until: '2028-01-01', status: 'pending', reason: '代课' }
  let grants = admin ? [grant] : []
  const group = { id: 8, name: '软件工程2301', teacher: 'proach', semester: '2026-2027-1', status: 'active',
    role: teacher ? 'teacher' : assistant ? 'assistant' : 'student', membership_status: 'active', is_manager: teacher,
    can_review: teacher || assistant, pending_count: teacher || assistant ? 1 : 0, member_count: 39 }
  const exam = { id: 42, title: '数据结构期末考试', exam_type: 'exam', phase: 'running', can_enter: !teacher,
    participant_count: 20, start_time: '2026-12-28 09:00:00', end_time: '2026-12-28 11:00:00' }
  const hw = { ...exam, id: 43, title: '栈与队列 · 课后练习', exam_type: 'homework', end_time: '2026-12-30 23:59:00' }
  const past = { ...hw, id: 44, title: '线性表单元作业', phase: 'scored', can_enter: false, score_public: true, finished: true, my_score: 0 }
  const member = { id: 20, user_id: 10, role: 'student', username: 'demo', real_name: '测试同学', student_id: '2301001' }
  const drafts = new Map()
  const errors = []
  let liveReads = 0
  let entered = 0
  let finished = 0
  let submissions = 0
  let requestId
  let classes = scenario === 'join' ? [] : [group]
  const open = url => page.goto('http://localhost' + url)
  const by = text => page.getByText(text, { exact: true })
  const click = text => by(text).first().click()
  const confirm = () => page.locator('.van-dialog__confirm').click()
  const shot = async name => {
    if (process.env.PREVIEW_DIR) await page.screenshot({path: path.join(process.env.PREVIEW_DIR, name + '.png')})
  }
  page.on('pageerror', e => errors.push(e.message))
  page.on('console', msg => { if (msg.text().includes('[vue-i18n]')) errors.push(msg.text()) })
  await page.route('**/*', async route => {
    const req = route.request()
    const { pathname, searchParams: params } = new URL(req.url())
    const ok = data => route.fulfill({ json: { error: null, data } })
    const method = req.method()
    const body = req.postData() ? req.postDataJSON() : {}
    const key = body.problem_id + ':' + body.language
    if (!pathname.startsWith('/api/')) return route.fulfill({ path: path.join(dist, pathname.startsWith('/assets/') ? pathname.slice(1) : 'index.html') })
    if (pathname === '/api/profile') return ok({ user: { id: 5, admin_type: admin ? 'Super Admin' : teacher || scenario === 'grant' ? 'Teacher' : 'Regular User' }, school_enabled: true })
    const api = pathname === '/api/self_test' ? 'self_test' : pathname.slice('/api/school/'.length)
    if (api === 'exam/live/' && params.get('class_id') !== (liveReads < 3 ? '8' : null)) errors.push('bad live scope')
    if (['exam/score/','class/homework/','exam/'].includes(api) && params.get('class_id') !== '8') errors.push('missing class scope')
    switch (method + ' ' + api) {
      case 'GET class/': return ok(classes)
      case 'GET class/grant/': return ok(grants)
      case 'POST class/grant/':
        if (admin || String(body.class_id) !== '16' || body.reason !== '代课' || body.until !== grant.until) errors.push('grant request')
        grants = [{ ...grant, name: '' }]
        return ok(grants[0])
      case 'PUT class/grant/':
        if (!admin || body.action !== 'approve' || body.id !== 7) errors.push('approval')
        grant.status = 'approved'
        return ok(grant)
      case 'POST exam/session/':
        if (!entered || body.exam_id !== 43) errors.push('unexpected heartbeat')
        return ok({ ...hw, state:'active', remain_seconds:1800, require_fullscreen:false,anti_switch_screen:false,exit_policy:'allow' })
      case 'POST class/member/':
        if (body.invite_code !== 'QWERTY') errors.push('wrong code')
        classes = [{ ...group, membership_status: 'pending' }]
        return ok({ status: 'pending' })
      case 'DELETE class/member/':
        if (params.get('expected_status') !== 'pending') errors.push('wrong state')
        classes = []
        return ok(null)
      case 'GET class/detail/':
        if (params.get('id') !== '8') return route.fulfill({ json: {error:'denied',data:'denied'} })
        return ok(group)
      case 'GET exam/': return ok([past, hw, exam])
      case 'GET class/member/':
        if (!group.can_review || params.get('class_id') !== '8') errors.push('member list scope')
        return ok(group.pending_count || params.get('status') === 'active' ? [member] : [])
      case 'PUT class/member/':
        if (!group.can_review || body.member_id !== 20 || body.action !== 'approve' || body.class_id !== 8) errors.push('review scope')
        group.pending_count = 0
        group.member_count++
        return ok(null)
      case 'GET class/homework/':
        if (!teacher) errors.push('not manager')
        return ok({ total: 1, tasks: [{...hw, count:40, done:26, started:34, late:0}], students: [{ ...member, tasks: {43: {answered:1,total:2}} }] })
      case 'GET exam/monitor/report/':
        if (!teacher || params.get('exam_id') !== '44' || params.get('class_id') !== '8') errors.push('bad report scope')
        return ok({ title:exam.title, phase:'scored', updated:'2026-12-28 11:12:34', rows:[
          {...member, state:'submitted', answered:2, total:3, events:{switch_screen:2}, review_state:'review_follow', review:{detail:'张老师 · 待核实情况'}},
          {...member, user_id:11, real_name:'林同学', username:'lin', student_id:'2301002', state:'closed', events:{},review_state:'none'}
        ]})
      case 'GET exam/monitor/':
        if (teacher && params.get('exam_id') === '44' && params.get('class_id') === '8' && params.get('user_id') === '10') {
          return ok({events:[{id:'r1',event_type:'review_follow',create_time:'2026-12-28 11:05:22', detail:'待核实情况'}],before:null})
        }
        if (!teacher || params.get('exam_id') !== '42' || params.get('class_id') !== '8' || params.get('user_id') !== '10') errors.push('bad history scope')
        if (params.get('before') === 'm2') return ok({events:[{id:'m1',event_type:'fullscreen_exit',create_time:'2026-12-28 09:01:14'}],before:null})
        return ok({events:[{id:'m3',event_type:'warn',create_time:'2026-12-28 09:09:14',acknowledged_at:'2026-12-28 09:09:27'}, {id:'m2',event_type:'switch_screen',create_time:'2026-12-28 09:08:14', detail:'切屏记录示例'}],before:'m2'})
      case 'GET exam/live/':
        liveReads++
        if (liveReads === 2) return route.fulfill({status:503, json:{}})
        if (liveReads === 5) return route.fulfill({json:{error:'error',data:'无权查看'}})
        return ok({ phase:'running', updated:'2026-12-28 09:10:00',
          title:exam.title, can_expand:liveReads === 3,
          classes:liveReads === 4 ? [{id:8,name:group.name},{id:9,name:'软件工程2302'}] : [{id:8,name:group.name}],
          rows: [{ ...member, class_ids:[8], state:'online', answered:1,total:3,attention_count:3,events:{connection_lost:liveReads,switch_screen:3} },
            {...member, user_id:11, real_name:'林同学',student_id:'2301002',username:'lin',class_ids:[8],state:'waiting', events:{},attention_count:0},
            ...(liveReads === 4 ? [{...member,user_id:12,real_name:'吴同学',student_id:'2302001',username:'wu',class_ids:[9],state:'submitted',answered:3,total:3,events:{},attention_count:0}] : [])] })
      case 'GET exam/score/': return ok(teacher
        ? { title:past.title,is_teacher:true,exam_type:'exam',phase:'scored',stats:{attended:38,count:40,average:83,highest:99}, rows:[{...member,has_participation:true,total_score:90,max_score:100,state:'closed'}] }
        : { title:past.title,score_public:scenario !== 'private',total_score:0,max_score:100,state:'closed',
          problems:[{problem_id:-1, title:'第一题',score:100}],problems_detail:{'-1':{score:0}},
          solutions:{'-1':{question:q1,value:'A',solution:{answer:'B',explanation:'队列先进先出。'}}} })
      case 'GET exam/session/': {
        const task = params.get('exam_id') === '42' ? exam : hw
        return ok({ ...task, state: entered ? 'active' : 'ready', require_fullscreen: scenario === 'protected',
          anti_switch_screen:false,exit_policy:'allow', start:task.start_time,end:task.end_time })
      }
      case 'POST exam/enter/':
        if (scenario !== 'work' || body.exam_id !== 43 || body.fullscreen !== false) errors.push('unexpected entry')
        entered++
        return ok({ ...hw, exit_policy:'allow',require_fullscreen:false,anti_switch_screen:false,allow_early_submit:true,
          remain_seconds:3600,my_submissions_used:0,max_submissions:5,pending_drafts:[],
          problems:[q1,q2,q3].map(q => ({ ...q,problem_id:q.id,my_submission_count:0 })) })
      case 'GET exam/problem/': {
        const q = [q1,q2,q3].find(q => String(q.id) === params.get('problem_id'))
        return ok({ ...q, exam_score:25,drafts: Array.from(drafts.values()).filter(d => d.problem_id === q.id) })
      }
      case 'POST self_test':
        if (body.code !== 'print(1)' || body.language !== 'Python3') errors.push('bad homework test')
        return ok({ result:-1, output:'1', time_cost:3, memory_cost:1048576 })
      case 'POST exam/draft/':
        if (body.exam_id !== 43 || !entered) errors.push('unexpected draft')
        if (body.problem_id === -3 && !body.revision) return ok({conflict:true,current:{revision:2,language:'answer',code:'"云端"',answered:true}})
        drafts.set(key, { ...body, revision:body.revision+1,answered:true,unsubmitted:body.problem_id>0 })
        return ok(drafts.get(key))
      case 'GET exam/submit/': return ok(submissions ? [{ result:0,language:'Python3',id:1 }] : [])
      case 'POST exam/submit/':
        if (!body.request_id || body.code !== 'print(1)' || body.language !== 'Python3') errors.push('bad submission')
        if (!requestId) { requestId = body.request_id; return route.abort() }
        if (requestId !== body.request_id) errors.push('retry token changed')
        submissions++
        return ok({ submissions_used:1 })
      case 'POST exam/finish/':
        if (body.exit || body.exam_id !== 43) errors.push('wrong hand-in')
        finished++
        return ok(null)
      default: errors.push(method + ' ' + pathname); return ok(null)
    }
  })
  try {
    if (scenario === 'work') {
      await open('/exam/43?class_id=8')
      await click('开始作业')
      assert.equal(entered, 0)
      await confirm()
      await by('队列').waitFor()
      await page.locator('.van-dialog').waitFor({state: 'hidden'})
      await shot('homework')
      await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')))
      await page.waitForFunction(() => document.querySelector('.van-nav-bar__right').innerText.startsWith('00:'))
      await click('队列')
      await click('下一题')
      await click('编写代码')
      await page.locator('.cm-content').waitFor()
      assert.equal(drafts.get('-1:answer').code, '"B"')
      assert.equal(await page.locator('.katex').count(), 1)
      await page.locator('select').selectOption('Python3')
      await page.waitForFunction(() => document.querySelector('.cm-content')?.innerText.trim() === '')
      await page.locator('.cm-content').fill('print(1)')
      await page.locator('.try').click()
      await page.getByText(/3 ms/).waitFor()
      assert.equal(submissions, 0)
      await page.locator('.studio .send').click()
      await page.waitForTimeout(500)
      await page.locator('.studio .send').click()
      await by('通过').waitFor()
      await click('下一题')
      await page.locator('textarea').fill('后进先出')
      await click('立即同步')
      await click('保留本机版本')
      await confirm()
      await by('已同步').waitFor()
      assert.equal(drafts.get('-3:answer').revision, 3)
      await click('提前交卷')
      await confirm()
      await by('已交卷').waitFor()
      assert.deepEqual([entered,submissions,finished],[1,1,1])
    } else if (admin || scenario === 'grant') {
      await open('/class?list=1')
      await click('管理授权')
      if (admin) {
        await click('通过申请')
        await confirm()
        await by('已授权').waitFor()
      } else {
        const fields = page.locator('.school-sheet:visible')
        await fields.locator('input').first().fill('16')
        await fields.locator('input[type=date]').fill('2028-01-01')
        await fields.locator('textarea').fill('代课')
        await click('申请管理班级')
        await by('待审核').waitFor()
        assert.equal(await by('通过申请').count(),0)
      }
    } else if (scenario === 'join') {
      await open('/class')
      await click('加入班级')
      await page.locator('input').first().fill('QWERTY')
      await click('确认')
      await click('撤销申请')
      await confirm()
      await by('暂无班级').waitFor()
    } else if (teacher || assistant) {
      await open('/class/8')
      await by('成员 · 1').waitFor()
      await shot(scenario)
      await click('成员 · 1')
      await click('通过申请')
      await confirm()
      await by('暂无数据').waitFor()
      assert.equal(group.pending_count,0)
      if (teacher) {
        await click('作业进度')
        await click('查看明细')
        await by('1 / 2').waitFor()
        await click('考试与作业')
        await click('作答进度')
        await page.locator('.school-status.online').waitFor()
        await page.locator('.filters select').selectOption('attention')
        assert.equal(await page.locator('.history-btn').count(), 1)
        await page.locator('.history-btn').click()
        await by('切屏记录示例').waitFor()
        await by('个人警告').waitFor()
        await by('学生已确认 · 12-28 09:09:27').waitFor()
        await click('更早的记录')
        await by('退出全屏').waitFor()
        await by('切屏记录示例').waitFor()
        await page.locator('.monitor-sheet .van-popup__close-icon').click()
        await page.locator('.monitor-sheet').waitFor({state:'detached'})
        await click('刷新')
        await page.locator('.stale').waitFor()
        assert.equal(await page.locator('.school-status.online').count(),1)
        await by('连接中断 3 次').waitFor()
        await click('全部班级 ›')
        await page.locator('.filters select').last().selectOption('')
        await by('吴同学').waitFor()
        await shot('mobile-live')
        await page.locator('.filters select').first().selectOption('9')
        assert.equal(await page.locator('.history-btn').count(),1)
        await by('吴同学').waitFor()
        await page.locator('.filters select').first().selectOption('8')
        await page.locator('.school-status.online').waitFor()
        await click('刷新')
        await page.locator('.school-status.online').waitFor({state:'detached'})
        assert.equal(await page.locator('.stale').count(),0)
        await open('/exam/44/score?class_id=8')
        await by('83').waitFor()
        await click('监考报告 ›')
        await by('林同学').waitFor()
        await page.locator('.filters select').selectOption('review_follow')
        assert.equal(await page.locator('.school-row').count(), 1)
        await shot('mobile-report')
        await page.locator('.school-row .history-btn').click()
        await by('待核实情况').waitFor()
      } else assert.equal(await by('作业进度').count(),0)
    } else if (scenario === 'private') {
      await open('/exam/44/score?class_id=8')
      await by('成绩尚未发布').waitFor()
      assert.equal(await by('第一题').count(),0)
      await open('/class/99')
      await page.locator('.van-empty').waitFor()
      assert.equal(await page.locator('.task').count(),0)
    } else {
      await open('/class')
      await by('考试说明').waitFor()
      await shot('class')
      await click('考试说明')
      await by('可以开始作答').waitFor()
      assert.equal(await by('开始作业').count(),0)
      await open('/exam/43?class_id=8')
      await by('要求全屏作答').waitFor()
      assert.equal(await by('开始作业').count(),0)
      await open('/exam/44/score?class_id=8')
      await click('查看题目与解析')
      await by('队列先进先出。').waitFor()
      assert.equal(entered,0)
    }
    assert.deepEqual(errors, [])
    console.log('PASS',scenario)
  } catch (e) {
    console.error(scenario, errors, (await page.locator('body').innerText()).slice(0,220),e.message.slice(0,350))
    process.exitCode = 1
  } finally { await page.close() }
}
;(async () => {
  const browser = await chromium.launch({executablePath:process.env.CHROME_PATH,headless:true})
  try { await Promise.all(['teacher','assistant','protected','work','join','private','admin','grant'].map(s => run(browser,s))) }
  finally { await browser.close() }
})().catch(e => { console.error(e); process.exitCode=1 })
