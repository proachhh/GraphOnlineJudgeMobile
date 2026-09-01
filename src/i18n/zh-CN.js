// 移动端中文语言包（默认语言）
export default {
  // 通用
  common: {
    confirm: '确认',
    cancel: '取消',
    save: '保存',
    submit: '提交',
    search: '搜索',
    loading: '加载中...',
    loadMore: '加载更多',
    noMore: '没有更多了',
    empty: '暂无数据',
    refresh: '刷新',
    retry: '重试',
    back: '返回',
    all: '全部',
    logout: '退出登录',
    login: '登录',
    register: '注册',
    settings: '设置',
    language: '语言',
    networkError: '网络异常，请稍后重试',
    refreshSuccess: '刷新成功'
  },
  // 底部导航
  tabBar: {
    home: '首页',
    problems: '题库',
    contests: '竞赛',
    ai: 'AI 助手',
    forum: '社区',
    mine: '我的'
  },
  // 首页
  home: {
    announcements: '公告',
    hotProblems: '热门题目',
    quickEntry: '快捷入口',
    goPractice: '去练习',
    noAnnouncement: '暂无公告',
    totalProblems: '题目总数',
    totalSubmissions: '总提交数',
    users: '用户数',
    viewAll: '查看全部',
    ranking: '排行榜',
    contests: '竞赛',
    submissions: '提交记录',
    knowledgePoints: '知识点',
    problemCount: '{n} 题',
    mastery: '掌握度',
    noKnowledge: '暂无知识点',
    hot: '热门',
    noHotProblems: '暂无热门题目',
    noSubmissionData: '暂无提交数据',
    acceptanceSummary: '通过率 {rate}% · 提交 {total}'
  },
  // 题库
  problems: {
    title: '题库',
    difficultyAll: '全部',
    easy: '简单',
    medium: '中等',
    hard: '困难',
    randomOne: '随机一题',
    noProblem: '暂无题目',
    searchPlaceholder: '搜索题目 ID 或标题',
    listTitle: '题目列表',
    acRate: '通过率',
    tagSeparator: '、',
    unclassified: '未分类'
  },
  // 题目详情
  problemDetail: {
    description: '题目描述',
    input: '输入格式',
    output: '输出格式',
    samples: '样例',
    hint: '提示',
    submit: '提交代码',
    mySubmit: '我的提交',
    timeLimit: '时间限制',
    memoryLimit: '内存限制',
    tags: '标签',
    submitted: '已提交',
    acRate: '通过率'
  },
  // 登录
  login: {
    title: '欢迎回来',
    subtitle: '登录你的账号',
    usernamePlaceholder: '用户名 / 邮箱',
    passwordPlaceholder: '密码',
    loginBtn: '登 录',
    noAccount: '还没有账号？',
    goRegister: '立即注册',
    loginSuccess: '登录成功',
    loginFailed: '用户名或密码错误',
    brand: '知识图谱OJ · 智能编程学习平台',
    contactAdmin: '请联系管理员注册账号',
    fillBoth: '请输入用户名和密码'
  },
  // 我的
  user: {
    title: '我的',
    submissions: '提交数',
    accepted: '通过数',
    acRate: 'AC 率',
    rank: '排名',
    mySubmissions: '我的提交',
    ranking: '排行榜',
    forum: '论坛社区',
    profile: '学习画像',
    notLoggedIn: '未登录',
    lazyMotto: '这个人很懒，什么都没留下',
    logoutSuccess: '已退出登录',
    noLearningData: '暂无学习数据',
    defaultName: '用户'
  },
  // 学习画像
  profile: {
    title: '学习画像',
    knowledgeMastery: '知识点掌握',
    langStats: '语言统计',
    beatUsers: '超越了 {percent}% 的用户'
  },
  // 设置
  settings: {
    title: '设置',
    account: '账号',
    changePassword: '修改密码',
    changeAvatar: '修改头像',
    general: '通用',
    about: '关于',
    currentVersion: '当前版本',
    appName: '应用名称',
    oldPassword: '旧密码',
    oldPasswordPlaceholder: '请输入旧密码',
    newPassword: '新密码',
    newPasswordPlaceholder: '不少于6位',
    confirmPassword: '确认密码',
    confirmPasswordPlaceholder: '请再次输入新密码',
    chooseImage: '选择图片',
    avatarTip: '支持 JPG / PNG，建议尺寸 200x200',
    uploadAvatar: '上传头像',
    imageReadFailed: '图片读取失败',
    chooseImageFirst: '请先选择图片',
    avatarUpdated: '头像更新成功',
    fillAllFields: '请填写所有字段',
    passwordTooShort: '新密码不少于6位',
    passwordMismatch: '两次密码不一致',
    passwordChanged: '密码修改成功',
    languageSwitched: '语言已切换'
  },
  // 社区
  forum: {
    title: '社区',
    newPost: '发布动态',
    postTitle: '标题（必填）',
    postContent: '分享你的想法...',
    publish: '发布',
    like: '点赞',
    comment: '评论',
    bookmark: '收藏',
    reply: '回复'
  },
  // 竞赛
  contests: {
    title: '竞赛',
    ongoing: '进行中',
    upcoming: '即将开始',
    ended: '已结束',
    noContest: '暂无竞赛'
  },
  // AI 聊天
  aiChat: {
    title: 'AI 助手',
    inputPlaceholder: '输入你的问题...',
    send: '发送',
    thinking: '思考中...',
    welcome: '你好！我是你的 AI 编程助手，有什么可以帮你？'
  },
  // 提交记录
  submissions: {
    title: '提交记录',
    result: '结果',
    language: '语言',
    time: '耗时',
    memory: '内存',
    noSubmission: '暂无提交记录'
  },
  // 排行榜
  ranking: {
    title: '排行榜',
    user: '用户',
    solved: '解题数',
    score: '分数'
  }
}
