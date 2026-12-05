<!-- @模块：src/views/GuessBuilding.vue —— 猜楼挑战 · 每日一题 -->
<script setup>
/**
 * 猜楼挑战（贴吧小应用「游戏角」移植版）
 * - 每天一个青大地标，6 次机会，按字给出 Wordle 式颜色提示
 * - 同一天所有同学题目相同（按本地日期轮换）
 * - 猜测记录仅存本机 localStorage，保留最近 30 天
 */
import { ref, computed } from 'vue'
import { GUESS_PLACES, guessDateKey, guessTarget, guessMarks } from '../data/guessPlaces.js'
import { useI18n } from '../i18n/index.js'
import { getJson, setJson } from '../utils/safeStorage.js'

const { t } = useI18n()
const emit = defineEmits(['back'])

const KEY = 'qdu_guess_v1'
const MAX_TRIES = 6

function loadAll() {
  const v = getJson(KEY, {})
  return v && typeof v === 'object' && !Array.isArray(v) ? v : {}
}

function ensureDay(all, key) {
  if (!all[key] || !Array.isArray(all[key].guesses)) {
    all[key] = { guesses: [], done: false, win: false }
  }
  return all[key]
}

function prune(all) {
  const keys = Object.keys(all).sort()
  if (keys.length <= 30) return
  const next = {}
  keys.slice(-30).forEach((k) => { next[k] = all[k] })
  Object.keys(all).forEach((k) => { delete all[k] })
  Object.assign(all, next)
}

const allData = ref(loadAll())
const dayKey = ref(guessDateKey())
const today = ref(ensureDay(allData.value, dayKey.value))
const target = ref(guessTarget())
const showMore = ref(false)
const shareTip = ref('')
let shareTimer = null

prune(allData.value)
setJson(KEY, allData.value)

const left = computed(() => Math.max(0, MAX_TRIES - today.value.guesses.length))
const pool = computed(() => GUESS_PLACES.filter((p) => p.n.length === target.value.n.length))
const shown = computed(() => (showMore.value ? pool.value : pool.value.slice(0, 9)))
const winCount = computed(() => Object.keys(allData.value).filter((k) => allData.value[k] && allData.value[k].win).length)

const history = computed(() =>
  today.value.guesses.map((g) => {
    const place = GUESS_PLACES.find((x) => x.n === g)
    const marks = guessMarks(target.value.n, g)
    return {
      name: g,
      chars: g.split('').map((ch, i) => ({ ch, mark: marks[i] })),
      campusSame: !!(place && place.c === target.value.c),
      typeSame: !!(place && place.t === target.value.t)
    }
  })
)

function syncDay() {
  const k = guessDateKey()
  if (k === dayKey.value) return
  dayKey.value = k
  target.value = guessTarget()
  const all = loadAll()
  allData.value = all
  today.value = ensureDay(all, k)
  prune(all)
  setJson(KEY, all)
}

function save() {
  const all = allData.value
  all[dayKey.value] = today.value
  prune(all)
  setJson(KEY, all)
}

function pick(name) {
  syncDay()
  const st = today.value
  if (st.done || st.guesses.includes(name)) return
  const guesses = st.guesses.concat([name])
  const won = name === target.value.n
  today.value = {
    guesses,
    done: won || guesses.length >= MAX_TRIES,
    win: won
  }
  save()
}

async function share() {
  const st = today.value
  const lines = st.guesses.map((g) =>
    guessMarks(target.value.n, g).map((m) => (m === 'green' ? '🟩' : m === 'yellow' ? '🟨' : '⬜')).join('')
  )
  const text = t('guess.shareText', {
    date: dayKey.value,
    result: st.win ? t('guess.shareWin', { n: st.guesses.length, name: target.value.n }) : t('guess.shareLose', { name: target.value.n }),
    grid: lines.join('\n')
  })
  try {
    if (navigator.share) {
      await navigator.share({ title: t('guess.title'), text })
      return
    }
  } catch {
    return
  }
  try {
    await navigator.clipboard.writeText(text)
    shareTip.value = t('guess.copied')
  } catch {
    shareTip.value = t('guess.copyFail')
  }
  clearTimeout(shareTimer)
  shareTimer = setTimeout(() => { shareTip.value = '' }, 2200)
}
</script>

<template>
  <div class="view-top">
    <button class="back-btn" @click="emit('back')">{{ t('common.back') }}</button>
    <div class="view-title">{{ t('guess.title') }}</div>
    <div class="view-sub">{{ t('guess.subFull') }}</div>
  </div>

  <div class="guess-hero">
    <div class="gh-emoji">🏛️</div>
    <div class="gh-main">
      <div class="gh-title">{{ t('guess.today') }}</div>
      <div class="gh-sub">{{ t('guess.targetHint', { n: target.n.length }) }}</div>
    </div>
    <div class="gh-badge">{{ today.done ? (today.win ? t('guess.won') : t('guess.ended')) : t('guess.left', { n: left }) }}</div>
  </div>

  <div class="guess-tips">
    <span>🟩 {{ t('guess.tipGreen') }}</span>
    <span>🟨 {{ t('guess.tipYellow') }}</span>
    <span>⬜ {{ t('guess.tipGray') }}</span>
  </div>

  <div v-if="history.length" class="panel" style="margin-top:12px;">
    <div class="guess-row" v-for="(row, ri) in history" :key="ri">
      <div class="guess-chars">
        <span v-for="(c, i) in row.chars" :key="i" class="gch" :class="c.mark">{{ c.ch }}</span>
      </div>
      <div class="guess-hints">
        <span :class="{ ok: row.campusSame }">{{ row.campusSame ? t('guess.campusSame') : t('guess.campusDiff') }}</span>
        <span :class="{ ok: row.typeSame }">{{ row.typeSame ? t('guess.typeSame') : t('guess.typeDiff') }}</span>
        <span>{{ t('guess.chars', { n: target.n.length }) }}</span>
      </div>
    </div>
  </div>

  <template v-if="today.done">
    <div class="panel guess-result" style="margin-top:12px;">
      <div class="gr-emoji">{{ today.win ? '🎉' : '🙈' }}</div>
      <div class="gr-title">{{ today.win ? t('guess.winTitle') : t('guess.loseTitle', { name: target.n }) }}</div>
      <div class="gr-desc">{{ target.d }}</div>
      <div class="gr-meta">{{ t('guess.used', { n: today.guesses.length }) }} · {{ today.win ? t('guess.comeBack') : t('guess.nextDay') }}</div>
      <div class="gr-actions">
        <button class="btn accent" @click="share">{{ t('guess.share') }}</button>
        <button class="btn ghost" @click="emit('back')">{{ t('guess.back') }}</button>
      </div>
      <div v-if="shareTip" class="guess-copied">{{ shareTip }}</div>
    </div>
  </template>

  <template v-else>
    <div class="guess-grid">
      <button
        v-for="p in shown"
        :key="p.n"
        class="guess-choice"
        :disabled="today.guesses.includes(p.n)"
        @click="pick(p.n)"
      >
        <span>{{ p.n }}</span>
        <small>{{ p.c }} · {{ p.t }}</small>
      </button>
    </div>
    <button v-if="pool.length > 9" class="btn ghost" style="width:100%;margin-top:10px;" @click="showMore = !showMore">
      {{ showMore ? t('guess.collapse') : t('guess.expand', { n: pool.length }) }}
    </button>
  </template>

  <div class="guess-foot">
    {{ t('guess.foot', { n: winCount }) }}
  </div>
</template>

<style scoped>
.guess-hero {
  display: flex;
  align-items: center;
  gap: 13px;
  padding: 16px 18px;
  border-radius: 16px;
  background: linear-gradient(160deg, var(--primary-soft), var(--soft-fg));
  border: 1px solid var(--border);
}
.gh-emoji { font-size: 32px; line-height: 1; }
.gh-main { flex: 1; min-width: 0; }
.gh-title { font-size: 15px; font-weight: 800; }
.gh-sub { margin-top: 4px; font-size: 12px; color: var(--text-sub); line-height: 1.6; }
.gh-badge {
  flex-shrink: 0;
  padding: 5px 10px;
  border-radius: 999px;
  background: var(--card);
  border: 1px solid var(--border);
  font-size: 11px;
  font-weight: 800;
  color: var(--primary);
}
.guess-tips {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
  margin-top: 12px;
  font-size: 11px;
  color: var(--text-sub);
}
.guess-row { padding: 10px 0; border-bottom: 1px dashed var(--border); }
.guess-row:first-child { padding-top: 0; }
.guess-row:last-child { border-bottom: none; padding-bottom: 0; }
.guess-chars { display: flex; gap: 5px; flex-wrap: wrap; }
.gch {
  width: 31px;
  height: 31px;
  border-radius: 7px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  font-size: 15px;
  font-weight: 800;
  background: var(--soft-fg);
  border: 1px solid var(--border);
  color: var(--text);
}
.gch.green { background: #16a34a; border-color: #16a34a; color: #fff; }
.gch.yellow { background: #eab308; border-color: #eab308; color: #422006; }
.gch.gray { background: var(--soft-fg); color: var(--text-light); }
.guess-hints { display: flex; gap: 6px; flex-wrap: wrap; margin-top: 7px; }
.guess-hints span {
  font-size: 10px;
  padding: 2px 7px;
  border-radius: 999px;
  background: var(--soft-fg);
  color: var(--text-light);
  border: 1px solid var(--border);
}
.guess-hints span.ok { background: var(--soft-green-bg); color: var(--soft-green-text); border-color: var(--soft-green-border); }
.guess-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 8px; margin-top: 12px; }
@media (min-width: 560px) { .guess-grid { grid-template-columns: repeat(3, minmax(0, 1fr)); } }
.guess-choice {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 3px;
  padding: 11px 12px;
  border-radius: 11px;
  border: 1px solid var(--border);
  background: var(--card);
  color: var(--text);
  font-family: inherit;
  font-size: 13px;
  font-weight: 700;
  text-align: left;
  cursor: pointer;
  transition: border-color 0.15s, transform 0.12s;
}
.guess-choice:hover:not(:disabled) { border-color: var(--primary); transform: translateY(-1px); }
.guess-choice:disabled { opacity: 0.42; cursor: default; }
.guess-choice small { font-size: 10px; font-weight: 500; color: var(--text-light); }
.guess-result { text-align: center; padding: 22px 18px; }
.gr-emoji { font-size: 40px; line-height: 1.1; }
.gr-title { margin-top: 6px; font-size: 17px; font-weight: 900; }
.gr-desc { margin-top: 6px; font-size: 13px; line-height: 1.8; color: var(--text-sub); }
.gr-meta { margin-top: 5px; font-size: 11px; color: var(--text-light); }
.gr-actions { display: flex; gap: 8px; margin-top: 14px; }
.gr-actions .btn { flex: 1; }
.guess-copied { margin-top: 9px; font-size: 12px; color: var(--primary); font-weight: 700; }
.guess-foot { padding: 16px 8px 4px; text-align: center; font-size: 11px; color: var(--text-light); line-height: 1.8; }
</style>
