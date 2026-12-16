<!-- @模块：src/views/Adventure.vue —— 青大模拟器 · 文字冒险 -->
<script setup>
/**
 * 青大模拟器（贴吧小应用「游戏角」移植版）
 * - 简单版：4 章 18 个决策节点 + 12 种结局，选择改变学业/社交/体力/心态
 * - 完整版：8–10 学期 / 14 专业 / 9 个入学年级（默认青大版 + 2018–2025）/ 57 个结局 / 346 事件，见 DetailGame.vue
 * - 进度与结局册仅存本机 localStorage，无后端、无云同步
 * - 简单版 12 结局经穷举模拟验证可达；完整版 57 结局均有对应路径 / 延长路线
 */
import { ref, computed, onBeforeUnmount } from 'vue'
import { ADV, ADV_ATTRS, ADV_ENDINGS, ADV_START, advDefault, advEndingNode, advCompanions, advGradLead } from '../data/adventure.js'
import { DETAIL_ENDINGS } from '../data/adventureDetailEndings.js'
import { useI18n } from '../i18n/index.js'
import { getJson, setJson } from '../utils/safeStorage.js'
import DetailGame from '../components/adventure/DetailGame.vue'

const { t, lang } = useI18n()
const emit = defineEmits(['back'])

const STATE_KEY = 'qdu_adv_state_v1'
const ENDINGS_KEY = 'qdu_adv_endings_v1'
const DETAIL_TIP_KEY = 'qdu_adv_detail_tip_v1'

function loadState() {
  const base = advDefault()
  const saved = getJson(STATE_KEY, null)
  if (!saved || typeof saved !== 'object' || !ADV[saved.node]) return base
  return {
    ...base,
    ...saved,
    attrs: { ...base.attrs, ...(saved.attrs || {}) },
    flags: Array.isArray(saved.flags) ? saved.flags : [],
    log: Array.isArray(saved.log) ? saved.log : []
  }
}

function loadEndings() {
  const arr = getJson(ENDINGS_KEY, [])
  if (!Array.isArray(arr)) return []
  return arr.filter((id) => ADV_ENDINGS.includes(id))
}

const state = ref(loadState())
const endings = ref(loadEndings())
const askRestart = ref(false)
const shareTip = ref('')
const deltaTip = ref('')
const showDetail = ref(false)
const showDetailConfirm = ref(false)
const detailTipSeen = ref(getJson(DETAIL_TIP_KEY, false) === true)
const detailMetaVersion = ref(0)
let tipTimer = null
let shareTimer = null

const detailUnlocked = computed(() => endings.value.length > 0)
const detailEndingCount = computed(() => {
  detailMetaVersion.value
  const meta = getJson('qdu_adv_detail_meta_v1', null)
  return Array.isArray(meta?.endings) ? meta.endings.length : 0
})

const node = computed(() => ADV[state.value.node] || ADV[ADV_START])
const phase = computed(() => (node.value.end ? 'ending' : state.value.started ? 'play' : 'intro'))
const chapter = computed(() => node.value.ch || 4)
const progress = computed(() => Math.max(6, Math.min(100, Math.round(((chapter.value - 1) / 4) * 100))))
const attrList = computed(() =>
  ADV_ATTRS.map((a) => ({
    ...a,
    v: Math.max(0, Math.min(100, Number(state.value.attrs[a.k]) || 0))
  }))
)
const companions = computed(() => advCompanions(state.value.attrs, state.value.flags, state.value.grad))
const gradLead = computed(() => advGradLead(state.value.grad, companions.value.length))

function save() {
  setJson(STATE_KEY, state.value)
}

function start() {
  state.value = { ...advDefault(), started: true }
  save()
}

function showDelta(parts) {
  deltaTip.value = parts.join(' · ')
  clearTimeout(tipTimer)
  tipTimer = setTimeout(() => { deltaTip.value = '' }, 2400)
}

function choose(i) {
  const cur = node.value
  const c = cur && cur.choices && cur.choices[i]
  if (!c) return
  const attrs = { ...state.value.attrs }
  const parts = []
  for (const k of Object.keys(c.e || {})) {
    const before = Number(attrs[k]) || 0
    const after = Math.max(0, Math.min(100, before + Number(c.e[k])))
    attrs[k] = after
    const def = ADV_ATTRS.find((a) => a.k === k)
    if (def) parts.push(def.n + ' ' + (after - before >= 0 ? '+' : '') + (after - before))
  }
  const flags = state.value.flags.slice()
  if (c.f && !flags.includes(c.f)) flags.push(c.f)
  const log = state.value.log.concat([{ n: state.value.node, t: c.t }])
  let next = c.next
  let done = false
  let ending = ''
  if (next === 'final') {
    next = advEndingNode(attrs, flags)
    done = true
    ending = next
    if (!endings.value.includes(next)) {
      endings.value = endings.value.concat([next])
      setJson(ENDINGS_KEY, endings.value)
    }
  }
  state.value = {
    ...state.value,
    node: next,
    attrs,
    flags,
    log,
    grad: c.grad || state.value.grad || '',
    done,
    ending,
    started: true
  }
  save()
  if (parts.length) showDelta(parts)
}

async function shareEnding() {
  const n = node.value
  const a = state.value.attrs
  const text = t('adventure.shareText', {
    title: n.title,
    study: a.study,
    social: a.social,
    body: a.body,
    mind: a.mind
  })
  try {
    if (navigator.share) {
      await navigator.share({ title: '青大模拟器 · ' + n.title, text })
      return
    }
  } catch {
    return
  }
  try {
    await navigator.clipboard.writeText(text)
    shareTip.value = t('adventure.copied')
  } catch {
    shareTip.value = t('adventure.copyFail')
  }
  clearTimeout(shareTimer)
  shareTimer = setTimeout(() => { shareTip.value = '' }, 2200)
}

function openDetail() {
  if (!detailUnlocked.value) return
  if (detailTipSeen.value) {
    showDetail.value = true
    return
  }
  showDetailConfirm.value = true
}

function confirmDetail() {
  if (detailTipSeen.value) setJson(DETAIL_TIP_KEY, true)
  showDetailConfirm.value = false
  showDetail.value = true
}

function closeDetail() {
  showDetail.value = false
  detailMetaVersion.value++
}

function confirmRestart() {
  state.value = advDefault()
  save()
  askRestart.value = false
}

onBeforeUnmount(() => {
  clearTimeout(tipTimer)
  clearTimeout(shareTimer)
})
</script>

<template>
  <DetailGame v-if="showDetail" @back="closeDetail" />
  <template v-else>
  <div class="view-top">
    <button class="back-btn" @click="emit('back')">{{ t('common.back') }}</button>
    <div class="view-title">{{ t('adventure.title') }}</div>
    <div class="view-sub">{{ t('adventure.subFull') }}</div>
  </div>

  <!-- 封面 / 开始 -->
  <template v-if="phase === 'intro'">
    <div class="adv-cover">
      <div class="adv-cover-glow"></div>
      <div class="adv-cover-emoji">🧭</div>
      <div class="adv-cover-title">{{ t('adventure.coverTitle') }}</div>
      <div class="adv-cover-sub">{{ t('adventure.coverSub') }}</div>
      <div class="adv-cover-tags">
        <span>{{ t('adventure.tagChapters') }}</span>
        <span>{{ t('adventure.tagChoices') }}</span>
        <span>{{ t('adventure.tagEndings') }}</span>
      </div>
    </div>

    <div class="panel" style="margin-top:14px;">
      <div class="adv-rules">
        <p>· {{ t('adventure.rule1') }}</p>
        <p>· {{ t('adventure.rule2') }}</p>
        <p>· {{ t('adventure.rule3') }}</p>
        <p>· {{ t('adventure.rule4') }}</p>
      </div>
    </div>

    <button class="btn accent" style="width:100%;margin-top:14px;" @click="start">{{ t('adventure.start') }}</button>

    <div class="adv-detail-entry" :class="{ locked: !detailUnlocked }">
      <div class="ade-top">
        <span class="ade-badge">{{ t('adventure.detailBadge') }}</span>
        <b>{{ detailUnlocked ? t('adventure.detailTitle') : t('adventure.detailTitleLocked') }}</b>
      </div>
      <p class="ade-tags">{{ t('adventure.detailTags', { n: DETAIL_ENDINGS.length }) }}</p>
      <p class="ade-sub">{{ t('adventure.detailSub') }}</p>
      <div v-if="!detailUnlocked" class="ade-teaser">
        <span class="ade-teaser-badge">{{ t('adventure.completeTeaserBadge') }}</span>
        <b>{{ t('adventure.completeTeaserTitle') }}</b>
        <p>{{ t('adventure.completeTeaserText') }}</p>
        <div class="ade-preview">
          <span>{{ DETAIL_ENDINGS.length }} 结局</span>
          <span>8–10 学期</span>
          <span>7 属性</span>
          <span>真实时间线</span>
        </div>
      </div>
      <p v-if="lang !== 'zh'" class="ade-sub" style="opacity:.8;">{{ t('adventure.detailChineseOnly') }}</p>
      <button class="btn" :disabled="!detailUnlocked" @click="openDetail">
        {{ detailUnlocked ? (detailEndingCount ? t('adventure.detailEnterProgress', { n: detailEndingCount, m: DETAIL_ENDINGS.length }) : t('adventure.detailEnter')) : t('adventure.detailLockedBtn') }}
      </button>
    </div>

    <div v-if="endings.length" class="panel" style="margin-top:14px;">
      <div class="adv-book-head">
        <b>{{ t('adventure.endingBook') }}</b>
        <span>{{ endings.length }}/{{ ADV_ENDINGS.length }}</span>
      </div>
      <div class="adv-endings">
        <div v-for="id in ADV_ENDINGS" :key="id" class="adv-ending-chip" :class="{ got: endings.includes(id) }">
          <span>{{ endings.includes(id) ? ADV[id].emoji : '🔒' }}</span>
          {{ endings.includes(id) ? ADV[id].title : t('adventure.locked') }}
        </div>
      </div>
    </div>

    <div class="adv-note">{{ t('adventure.disclaimer') }}</div>
  </template>

  <!-- 剧情推进 -->
  <template v-else-if="phase === 'play'">
    <div class="adv-progress"><i :style="{ width: progress + '%' }"></i></div>

    <div class="panel" style="margin-top:12px;">
      <div class="adv-attrs">
        <div v-for="a in attrList" :key="a.k" class="adv-attr">
          <span class="aa-ico">{{ a.e }}</span>
          <span class="aa-name">{{ t('adventure.' + a.k) }}</span>
          <span class="aa-track"><i :style="{ width: a.v + '%', background: a.c }"></i></span>
          <b>{{ a.v }}</b>
        </div>
      </div>

      <div v-if="deltaTip" class="adv-delta">{{ deltaTip }}</div>

      <div class="adv-scene">
        <div class="adv-ch">{{ t('adventure.chapter', { n: chapter }) }} · {{ t('adventure.chapterTag') }}</div>
        <div class="adv-title">{{ node.title }}</div>
        <div class="adv-text">{{ node.text }}</div>
      </div>

      <div class="adv-choices">
        <button v-for="(c, i) in node.choices" :key="i" class="adv-choice" @click="choose(i)">
          <span class="ac-no">{{ i + 1 }}</span>
          <span class="ac-t">{{ c.t }}</span>
          <span class="ac-go">›</span>
        </button>
      </div>
    </div>

    <div class="adv-actions">
      <button class="btn ghost" @click="askRestart = true">{{ t('adventure.restart') }}</button>
    </div>
    <div class="adv-note">{{ t('adventure.saveNote') }}</div>
  </template>

  <!-- 结局 -->
  <template v-else>
    <div class="adv-end-hero">
      <div class="ae-emoji">{{ node.emoji }}</div>
      <div class="ae-label">{{ t('adventure.unlocked') }}</div>
      <div class="ae-title">{{ node.title }}</div>
      <div class="ae-text">{{ node.text }}</div>
    </div>

    <div class="panel" style="margin-top:12px;">
      <div class="adv-book-head">
        <b>{{ t('adventure.fourYears') }}</b>
        <span>{{ t('adventure.choicesMade', { n: state.log.length }) }}</span>
      </div>
      <div class="adv-attrs">
        <div v-for="a in attrList" :key="a.k" class="adv-attr">
          <span class="aa-ico">{{ a.e }}</span>
          <span class="aa-name">{{ t('adventure.' + a.k) }}</span>
          <span class="aa-track"><i :style="{ width: a.v + '%', background: a.c }"></i></span>
          <b>{{ a.v }}</b>
        </div>
      </div>
    </div>

    <div v-if="state.grad" class="panel" style="margin-top:12px;">
      <div class="adv-book-head">
        <b>{{ t('adventure.gradTitle') }}</b>
        <span>{{ t('adventure.gradSub') }}</span>
      </div>
      <p class="adv-grad-lead">{{ gradLead }}</p>
      <div class="adv-grad-list">
        <div v-for="p in companions" :key="p.k" class="adv-grad-row">
          <span class="ag-emoji">{{ p.emoji }}</span>
          <div class="ag-main">
            <b>{{ p.name }}</b>
            <p>{{ p.text }}</p>
          </div>
        </div>
        <div v-if="!companions.length" class="adv-grad-row alone">
          <span class="ag-emoji">📷</span>
          <div class="ag-main">
            <b>{{ t('adventure.gradAlone') }}</b>
            <p>{{ t('adventure.gradAloneText') }}</p>
          </div>
        </div>
      </div>
    </div>

    <div class="adv-actions">
      <button class="btn accent" @click="shareEnding">{{ t('adventure.share') }}</button>
      <button class="btn" @click="start">{{ t('adventure.playAgain') }}</button>
      <button v-if="detailUnlocked" class="btn" @click="openDetail">{{ t('adventure.detailEnter') }}</button>
      <button class="btn ghost" @click="emit('back')">{{ t('adventure.backHome') }}</button>
    </div>
    <div v-if="shareTip" class="adv-copied">{{ shareTip }}</div>
    <div class="adv-rank-tip">{{ t('adventure.gradRankTip') }}</div>

    <div class="panel" style="margin-top:14px;">
      <div class="adv-book-head">
        <b>{{ t('adventure.endingBook') }}</b>
        <span>{{ endings.length }}/{{ ADV_ENDINGS.length }}</span>
      </div>
      <div class="adv-endings">
        <div v-for="id in ADV_ENDINGS" :key="id" class="adv-ending-chip" :class="{ got: endings.includes(id) }">
          <span>{{ endings.includes(id) ? ADV[id].emoji : '🔒' }}</span>
          {{ endings.includes(id) ? ADV[id].title : t('adventure.locked') }}
        </div>
      </div>
    </div>

    <div class="adv-note">{{ t('adventure.endNote') }}</div>
  </template>

  <div v-if="askRestart" class="overlay" @click.self="askRestart = false">
    <div class="overlay-card">
      <div class="overlay-title">{{ t('adventure.restartTitle') }}</div>
      <div class="overlay-text">{{ t('adventure.restartConfirm') }}</div>
      <div class="overlay-actions">
        <button class="btn ghost" @click="askRestart = false">{{ t('adventure.cancel') }}</button>
        <button class="btn accent" @click="confirmRestart">{{ t('adventure.restartYes') }}</button>
      </div>
    </div>
  </div>

  <div v-if="showDetailConfirm" class="overlay" @click.self="showDetailConfirm = false">
    <div class="overlay-card adv-detail-confirm">
      <div class="overlay-title">{{ t('adventure.detailConfirmTitle') }}</div>
      <div class="overlay-text">
        {{ t('adventure.detailConfirmText', { n: DETAIL_ENDINGS.length }) }}
      </div>
      <div v-if="lang !== 'zh'" class="overlay-text" style="opacity:.8;">{{ t('adventure.detailChineseOnly') }}</div>
      <label class="adv-remember">
        <input v-model="detailTipSeen" type="checkbox" />
        {{ t('adventure.detailRemember') }}
      </label>
      <div class="overlay-actions">
        <button class="btn ghost" @click="showDetailConfirm = false">{{ t('adventure.detailCancel') }}</button>
        <button class="btn accent" @click="confirmDetail">{{ t('adventure.detailConfirmOk') }}</button>
      </div>
    </div>
  </div>
  </template>
</template>

<style scoped>
.adv-cover {
  position: relative;
  overflow: hidden;
  border-radius: 20px;
  padding: 28px 22px 24px;
  text-align: center;
  color: #fff;
  background: linear-gradient(160deg, #0b3a75 0%, #1b66c9 52%, #38bdf8 100%);
  box-shadow: 0 14px 34px rgba(13, 78, 168, 0.24);
}
.adv-cover-glow {
  position: absolute;
  width: 220px;
  height: 220px;
  right: -70px;
  top: -90px;
  border-radius: 50%;
  background: rgba(255, 255, 255, 0.22);
  filter: blur(2px);
}
.adv-cover-emoji { font-size: 52px; line-height: 1.1; }
.adv-cover-title { font-size: 25px; font-weight: 900; letter-spacing: 2px; margin-top: 6px; }
.adv-cover-sub { font-size: 13px; opacity: 0.9; margin-top: 7px; line-height: 1.7; }
.adv-cover-tags { display: flex; justify-content: center; gap: 8px; margin-top: 14px; flex-wrap: wrap; }
.adv-cover-tags span {
  font-size: 11px;
  padding: 4px 11px;
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.2);
  border: 1px solid rgba(255, 255, 255, 0.32);
}
.adv-rules p { margin: 0; font-size: 13px; line-height: 2; color: var(--text-sub); }
.adv-progress { height: 6px; border-radius: 6px; background: var(--bar); overflow: hidden; margin-top: 4px; }
.adv-progress i { display: block; height: 100%; border-radius: 6px; background: linear-gradient(90deg, #1b66c9, #38bdf8); transition: width 0.25s; }
.adv-attrs { display: flex; flex-direction: column; gap: 9px; }
.adv-attr { display: grid; grid-template-columns: 22px 42px 1fr 30px; align-items: center; gap: 8px; }
.aa-ico { font-size: 15px; }
.aa-name { font-size: 12px; color: var(--text-sub); }
.aa-track { height: 7px; border-radius: 999px; background: var(--bar); overflow: hidden; }
.aa-track i { display: block; height: 100%; border-radius: 999px; transition: width 0.3s; }
.adv-attr b { font-size: 13px; text-align: right; color: var(--text); }
.adv-delta {
  margin-top: 10px;
  padding: 7px 12px;
  border-radius: 9px;
  background: var(--primary-soft);
  color: var(--primary);
  font-size: 12px;
  font-weight: 700;
  text-align: center;
}
.adv-scene {
  margin-top: 14px;
  padding: 18px;
  border-radius: 16px;
  background: var(--soft-fg);
  border: 1px solid var(--border);
}
.adv-ch { font-size: 11px; font-weight: 800; letter-spacing: 1px; color: var(--primary); }
.adv-title { font-size: 20px; font-weight: 900; margin-top: 5px; }
.adv-text { margin-top: 10px; font-size: 14px; line-height: 1.95; color: var(--text-sub); white-space: pre-wrap; }
.adv-choices { display: flex; flex-direction: column; gap: 9px; margin-top: 14px; }
.adv-choice {
  display: flex;
  align-items: center;
  gap: 11px;
  width: 100%;
  padding: 13px 14px;
  border-radius: 12px;
  border: 1px solid var(--border);
  background: var(--card);
  color: var(--text);
  font-family: inherit;
  font-size: 14px;
  text-align: left;
  cursor: pointer;
  transition: border-color 0.15s, transform 0.12s;
}
.adv-choice:hover { border-color: var(--primary); transform: translateY(-1px); }
.adv-choice:active { transform: scale(0.99); }
.ac-no {
  flex: 0 0 26px;
  height: 26px;
  border-radius: 50%;
  background: var(--primary-soft);
  color: var(--primary);
  font-size: 12px;
  font-weight: 800;
  display: inline-flex;
  align-items: center;
  justify-content: center;
}
.ac-t { flex: 1; line-height: 1.5; }
.ac-go { color: var(--text-light); font-size: 18px; }
.adv-actions { display: flex; gap: 10px; margin-top: 14px; flex-wrap: wrap; }
.adv-actions .btn { flex: 1; min-width: 110px; }
.adv-copied { margin-top: 10px; text-align: center; font-size: 12px; color: var(--primary); font-weight: 700; }
.adv-grad-lead { margin: 2px 0 12px; font-size: 12.5px; line-height: 1.75; color: var(--text-sub); }
.adv-grad-list { display: flex; flex-direction: column; gap: 10px; }
.adv-grad-row { display: flex; gap: 10px; padding: 10px 12px; border-radius: 12px; background: var(--soft); border: 1px solid var(--border); }
.adv-grad-row.alone { background: var(--card); }
.ag-emoji { flex: 0 0 auto; font-size: 20px; line-height: 1.2; }
.ag-main b { display: block; font-size: 13px; margin-bottom: 3px; }
.ag-main p { margin: 0; font-size: 12.5px; line-height: 1.7; color: var(--text-sub); }
.adv-rank-tip { margin-top: 10px; padding: 9px 12px; border-radius: 10px; background: var(--primary-soft); color: var(--primary); font-size: 11.5px; line-height: 1.7; text-align: center; }
.adv-book-head { display: flex; justify-content: space-between; align-items: baseline; gap: 10px; margin-bottom: 10px; }
.adv-book-head b { font-size: 14px; }
.adv-book-head span { font-size: 12px; color: var(--text-light); }
.adv-endings { display: grid; grid-template-columns: repeat(auto-fill, minmax(108px, 1fr)); gap: 8px; }
.adv-ending-chip {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 8px 9px;
  border-radius: 10px;
  background: var(--soft-fg);
  border: 1px solid transparent;
  font-size: 12px;
  color: var(--text-light);
  opacity: 0.62;
}
.adv-ending-chip.got { opacity: 1; color: var(--text); border-color: var(--border); }
.adv-end-hero {
  padding: 26px 22px;
  border-radius: 20px;
  text-align: center;
  background: linear-gradient(160deg, var(--primary-soft), var(--soft-fg));
  border: 1px solid var(--border);
}
.ae-emoji { font-size: 48px; line-height: 1.1; }
.ae-label { margin-top: 8px; font-size: 11px; letter-spacing: 2px; color: var(--primary); font-weight: 800; }
.ae-title { font-size: 23px; font-weight: 900; margin-top: 4px; }
.ae-text { margin-top: 12px; font-size: 14px; line-height: 1.95; color: var(--text-sub); text-align: left; }
.adv-note { padding: 16px 8px 4px; text-align: center; font-size: 11px; color: var(--text-light); line-height: 1.8; }
.overlay {
  position: fixed;
  inset: 0;
  z-index: 60;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 20px;
  background: rgba(6, 20, 40, 0.55);
  backdrop-filter: blur(3px);
}
.overlay-card {
  width: 100%;
  max-width: 360px;
  padding: 22px;
  border-radius: 18px;
  background: var(--card);
  box-shadow: 0 20px 60px rgba(0, 0, 0, 0.3);
}
.overlay-title { font-size: 17px; font-weight: 800; }
.overlay-text { margin-top: 10px; font-size: 13px; line-height: 1.8; color: var(--text-sub); }
.overlay-actions { display: flex; gap: 10px; margin-top: 18px; }
.overlay-actions .btn { flex: 1; }
.adv-detail-entry {
  margin-top: 14px;
  padding: 16px;
  border-radius: 16px;
  border: 1px solid var(--primary);
  background: linear-gradient(160deg, var(--primary-soft), var(--card));
}
.adv-detail-entry.locked { border-color: var(--border); background: var(--soft-fg); opacity: 0.86; }
.ade-top { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
.ade-badge {
  padding: 2px 8px;
  border-radius: 999px;
  background: var(--primary);
  color: #fff;
  font-size: 10px;
  font-weight: 800;
  letter-spacing: 1px;
}
.adv-detail-entry.locked .ade-badge { background: var(--text-light); }
.ade-top b { font-size: 14px; }
.ade-tags { margin: 8px 0 0; font-size: 11px; color: var(--primary); font-weight: 700; }
.ade-sub { margin: 6px 0 12px; font-size: 12px; line-height: 1.8; color: var(--text-sub); }
.ade-teaser {
  margin: 10px 0 12px;
  padding: 12px 13px;
  border-radius: 12px;
  background: linear-gradient(135deg, rgba(56, 189, 248, 0.14), rgba(244, 114, 182, 0.1)), var(--card);
  border: 1px dashed rgba(27, 102, 201, 0.35);
}
.ade-teaser-badge {
  display: inline-block;
  padding: 1px 7px;
  border-radius: 999px;
  background: linear-gradient(90deg, #f59e0b, #ec4899);
  color: #fff;
  font-size: 9px;
  font-weight: 800;
  letter-spacing: 1px;
}
.ade-teaser b { display: block; margin-top: 6px; font-size: 13px; color: var(--text); }
.ade-teaser p { margin: 5px 0 0; font-size: 11px; line-height: 1.8; color: var(--text-sub); }
.ade-preview { display: flex; flex-wrap: wrap; gap: 5px; margin-top: 8px; }
.ade-preview span {
  padding: 2px 8px;
  border-radius: 999px;
  background: var(--card);
  border: 1px solid var(--border);
  font-size: 9px;
  font-weight: 700;
  color: var(--text-sub);
}
.adv-remember { display: flex; align-items: center; gap: 7px; margin-top: 12px; font-size: 12px; color: var(--text-sub); }
.adv-remember input { width: 15px; height: 15px; accent-color: var(--primary); }
</style>
