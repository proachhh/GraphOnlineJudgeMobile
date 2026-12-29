// These short drills are independent of published sets and never contain classroom items.
function question (kind, content, options, correct, explanation) {
  const choices = options.map((text, i) => ({ key: 'ABCD'[i], text }))
  return { question_type: kind, content, choices, correct_answer: correct, explanation, score: 1, blank_count: 1 }
}
const judge = (text, answer, explanation) => question('true_false', text, ['正确', '错误'], answer, explanation)
const multi = (text, options, correct, explanation) => question('multiple_choice', text, options, correct, explanation)
const fill = (text, answer, explanation) => question('fill_blank', text, [], [answer], explanation)
const single = (text, options, correct, explanation) => question('choice', text, options, correct, explanation)
export const quizzes = [
  { id: 'structures', title: '数据结构', questions: [
    single('依次将 1、2、3 入栈，弹出两次后，栈顶是什么？', ['1','2','3','栈空'], 'A', '栈遵循后进先出，依次弹出 3 和 2。'),
    multi('对无权图进行广度优先搜索，哪些说法正确？', ['通常用队列管理待访问顶点','可以求单源最少边数路径','必须使用递归','一次搜索一定遍历所有连通分量'], ['A','B'], '队列保证逐层扩展。从一个起点出发只能到达与它连通的部分。'),
    judge('二叉搜索树中所有键互异时，中序遍历得到严格递增序列。', 'A', '中序遍历按左子树、根、右子树的顺序访问。'),
    fill('一棵有 13 个结点的树有 ___ 条边。', '12', '除根结点外，每个结点都对应一条连接父结点的边。')
  ] },
  { id: 'systems', title: '操作系统', questions: [
    judge('进程进入阻塞态后，获得 CPU 就可以直接继续执行。', 'B', '进程需要先等到相应事件发生，进入就绪态后才能被调度。'),
    multi('以下哪些是死锁的必要条件？', ['互斥','请求并保持','可随时剥夺资源','循环等待'], ['A','B','D'], '四个必要条件为互斥、请求并保持、不可剥夺和循环等待。'),
    single('时间片轮转调度中，进程用完时间片但尚未完成，应回到哪里？', ['阻塞队列','就绪队列尾部','终止态'], 'B', '仍可运行的进程回到就绪队列等待下一轮。'),
    fill('在按字节寻址的系统中，页面大小为 4 KiB，页内偏移占 ___ 位。','12','4096 等于 2 的 12 次方。')
  ] },
  { id: 'networks', title: '计算机网络', questions: [
    single('路由器转发 IPv4 分组时主要根据哪个字段查表？', ['源端口','目的 IP 地址','源 MAC 地址'], 'B', '按目的 IP 地址进行最长前缀匹配。'),
    multi('下列哪些属于运输层协议？', ['TCP','IP','UDP','ARP'], ['A','C'], 'TCP 和 UDP 都为应用进程提供端到端通信。'),
    judge('TCP 保留应用每次写入的消息边界。', 'B', 'TCP 提供有序字节流，消息边界由应用层处理。'),
    fill('IPv4 地址的长度为 ___ 位。','32','IPv4 地址由四个 8 位字段组成。')
  ] },
  { id: 'architecture', title: '计算机组成原理', questions: [
    single('8 位补码能够表示的最小整数为多少？', ['−127','−128','−255'], 'B', '8 位补码的范围是 −128 到 127。'),
    multi('高速缓存利用了程序访问的哪些局部性？',['时间局部性','空间局部性','完全随机性'],['A','B'],'近期访问的数据及其相邻数据更可能被再次访问。'),
    judge('两台计算机执行同一程序，主频高的一台一定更快。','B','执行时间还取决于指令条数和每条指令平均时钟周期数。'),
    fill('按字节寻址时，16 根地址线最多可寻址 ___ KiB。','64','2 的 16 次方个字节等于 64 KiB。')
  ] }
]
for (const quiz of quizzes) quiz.questions.forEach((q,i) => { q.id = i + 1 })

export function grade (quiz, answers) {
  const questions = quiz.questions.map(q => {
    const answer = answers[q.id] ?? ''
    const correct = q.question_type === 'fill_blank'
      ? String(answer[0] ?? '').trim() === q.correct_answer[0]
      : JSON.stringify(answer) === JSON.stringify(q.correct_answer)
    return { ...q, answer, is_correct: correct, answer_score: Number(correct) }
  })
  return { exercise_set: quiz, questions, show_score: true, total_score: questions.filter(q => q.is_correct).length, status: 'graded' }
}

export function quizErrors (owner) {
  try { return JSON.parse(localStorage.getItem('ojm:quiz-errors:' + owner)) || {} } catch { return {} }
}
