/**
 * 路由与视图注册
 * ---------------------------------------------------------------------------
 * 单页应用使用 Hash 路由（兼容纯静态托管），本模块是「视图注册表」的单一来源：
 *  - VIEWS：应用 id → 视图组件的映射（新增应用时在此登记）
 *  - NAV_APPS：底部快捷导航配置（首页 + 高频应用）
 *  - useViewState()：组合式函数，封装打开应用 / 返回首页 / 解析地址栏 hash
 *
 * 新增一个应用页面的完整流程见 README「二次开发：新增应用」。
 */
import { ref, computed, markRaw } from 'vue'
import { SITE } from './config/site.js'
import { visitorId } from './utils/visitor.js'
import { recordAppOpen } from './agent/profile.js'
import { hitBusuanzi } from './utils/busuanzi.js'
import { isSlowConnection } from './utils/netHint.js'
import Home from './views/Home.vue'

/** 首页同步加载，其他页面懒加载（手机弱网首屏只下 ~200KB，应用页按需再下） */
const VIEWS = {
  campusNews: () => import('./views/CampusNews.vue'),
  timetable: () => import('./views/Timetable.vue'),
  studentId: () => import('./views/StudentId.vue'),
  physicalTest: () => import('./views/PhysicalTest.vue'),
  calendar: () => import('./views/Calendar.vue'),
  whatToEat: () => import('./views/WhatToEat.vue'),
  classroomNav: () => import('./views/ClassroomNav.vue'),
  canteen: () => import('./views/Canteen.vue'),
  quiz: () => import('./views/QuizGame.vue'),
  gpa: () => import('./views/GpaCalculator.vue'),
  foodWheel: () => import('./views/FoodWheel.vue'),
  officialSites: () => import('./views/OfficialSites.vue'),
  categories: () => import('./views/Categories.vue'),
  buildingMatch: () => import('./views/BuildingMatch.vue'),
  leaderTest: () => import('./views/LeaderTest.vue'),
  adventure: () => import('./views/Adventure.vue'),
  guessBuilding: () => import('./views/GuessBuilding.vue'),
  campus2048: () => import('./views/Campus2048.vue'),
  courseStats: () => import('./views/CourseStats.vue'),
  budget: () => import('./views/Budget.vue'),
  tiebaSentiment: () => import('./views/TiebaSentiment.vue'),
  contributors: () => import('./views/Contributors.vue'),
  siteStats: () => import('./views/SiteStats.vue'),
  assistant: () => import('./views/Assistant.vue'),
  campusWall: () => import('./views/CampusWall.vue'),
  reminder: () => import('./views/ReminderCenter.vue'),
  insights: () => import('./views/CommunityInsights.vue'),
  rebrand: () => import('./views/RebrandPreview.vue'),
  skills: () => import('./views/SkillMarket.vue'),
  aboutagent: () => import('./views/AboutAgent.vue'),
  importer: () => import('./views/CourseImporter.vue'),
  buildingGallery: () => import('./views/BuildingGallery.vue'),
  messages: () => import('./views/Messages.vue'),
  focus: () => import('./views/FocusTimer.vue'),
  data: () => import('./views/DataManager.vue'),
  jobs: () => import('./views/Jobs.vue'),
  compare: () => import('./views/Compare.vue'),
  flywheel: () => import('./views/Flywheel.vue'),
  transplant: () => import('./views/Transplant.vue'),
  profile: () => import('./views/Profile.vue')
}

/** 应用 id → 视图组件注册表（懒加载版，返回 Promise；直链分享由 setView 解析） */
export const VIEWS_LAZY = VIEWS

/** 组件缓存（避免重复动态导入；失败不缓存，下次可重试） */
const componentCache = new Map()

async function loadComponent(id) {
  if (componentCache.has(id)) return componentCache.get(id)
  const loader = VIEWS[id]
  if (!loader) return Home
  const mod = await loader()
  const comp = markRaw(mod.default)
  componentCache.set(id, comp)
  return comp
}

/** 底部快捷导航（首页 + 高频应用） */
export const NAV_APPS = [
  { id: 'assistant', icon: '🤖', label: '智能体', labelEn: 'Agent' },
  { id: 'campusNews', icon: '📢', label: '动态', labelEn: 'News' },
  { id: 'officialSites', icon: '🏛️', label: '官网', labelEn: 'Portal' },
  { id: 'budget', icon: '🧮', label: '生活费', labelEn: 'Budget' },
  { id: 'physicalTest', icon: '💪', label: '体测', labelEn: 'PE Test' },
  { id: 'classroomNav', icon: '🧭', label: '教室', labelEn: 'Rooms' },
  { id: 'calendar', icon: '📅', label: '校历', labelEn: 'Calendar' }
]

/** 应用页路由前缀（视图需匹配 parseHash 正则 /^#\/app\/(\w+)/） */
export const APP_ROUTE = '#/app/'

/**
 * 视图状态组合式函数：供 App.vue 使用
 * @returns {{ current: import('vue').Ref<string>, currentComp: import('vue').ComputedRef, openApp: Function, goHome: Function }}
 */
export function useViewState() {
  /** 当前视图 id（'home' 表示首页） */
  const current = ref('home')

  /** 当前视图组件（异步加载，失败回首页；loadingView 供骨架屏用） */
  const currentComp = ref(Home)
  const loadingView = ref(false)

  /** 加载并设置视图组件 */
  async function setView(id) {
    if (id === 'home') {
      currentComp.value = Home
      return
    }
    loadingView.value = true
    try {
      currentComp.value = await loadComponent(id)
    } catch {
      currentComp.value = Home
    } finally {
      loadingView.value = false
    }
  }

  /** 解析地址栏 hash，决定渲染哪个视图（支持分享链接直达应用页） */
  function parseHash() {
    const m = location.hash.match(/^#\/app\/(\w+)/)
    const id = m && VIEWS[m[1]] ? m[1] : 'home'
    current.value = id
    setView(id)
    // 不蒜子计数：每次导航（hashchange + 初始）注入一次 JSONP → site_pv +1，
    // page_pv 按 path 缓存进共享模块（VisitStats 读此状态展示）
    hitBusuanzi(id === 'home' ? '/' : '/app/' + id)
  }
  window.addEventListener('hashchange', parseHash)
  parseHash()

  /** 打开应用页 */
  function openApp(id) {
    current.value = id
    location.hash = APP_ROUTE + id
    setView(id)
    window.scrollTo(0, 0)
    try { recordAppOpen(id) } catch { /* 画像行为记录失败不挡主流程 */ }
    reportApp(id)
  }

  /** 返回首页 */
  function goHome() {
    current.value = 'home'
    currentComp.value = Home
    location.hash = '#/'
    window.scrollTo(0, 0)
  }

  return { current, currentComp, openApp, goHome, loadingView }
}

/** 预加载热门应用（首页空闲后调用，手机 WiFi 下提前 warming，被同源站验证有效） */
export function preloadPopular() {
  const popular = ['campusWall', 'timetable', 'classroomNav', 'whatToEat', 'campusNews']
  // 弱网/省流模式不预载：预载是锦上添花，不该和首屏抢带宽
  if (isSlowConnection()) return
  const idle = window.requestIdleCallback || ((fn) => setTimeout(fn, 3000))
  idle(() => {
    popular.forEach((id) => {
      loadComponent(id).catch(() => { /* 弱网跳过，下次点击再下 */ })
    })
  })
}

/** 应用打开自动上报（本站舆情 · 纯自动化；每会话每应用限报 1 次，控制计数服务请求量） */
const SESSION_REPORT_KEY = 'qdu_reported_apps'
function reportApp(id) {
  const api = SITE.counter && SITE.counter.api
  if (!api || typeof fetch !== 'function') return
  // 静态降级期间（额度超限）不上报，避免无效请求
  if (SITE.counter && SITE.counter.staticMode) return
  let reported = []
  try { reported = JSON.parse(sessionStorage.getItem(SESSION_REPORT_KEY)) || [] } catch { /* noop */ }
  if (reported.includes(id)) return
  reported.push(id)
  try { sessionStorage.setItem(SESSION_REPORT_KEY, JSON.stringify(reported)) } catch { /* noop */ }
  fetch(api + '/api/hit?vid=' + encodeURIComponent(visitorId()) + '&app=' + encodeURIComponent(id)).catch(() => {})
}