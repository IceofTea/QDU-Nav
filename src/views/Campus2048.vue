<!-- @模块：src/views/Campus2048.vue —— 青大 2048 · 地标合成 -->
<script setup>
/**
 * 青大 2048（贴吧小应用「游戏角」移植版）
 * - 2 → 青大 → 浮山 → 金家岭 → 松山 → 剑湖 → 慧湖 → 水上餐厅
 *   → 仁园 → 图文中心 → 双子楼 → 校徽 → 传奇
 * - 支持键盘方向键、触摸滑动、屏幕方向按钮与撤销
 * - 棋盘、分数、最高分仅存本机 localStorage，无后端
 */
import { ref, computed, onMounted, onBeforeUnmount } from 'vue'
import { G2048, g2048Tile } from '../data/campus2048.js'
import { useI18n } from '../i18n/index.js'
import { getJson, setJson } from '../utils/safeStorage.js'

const { t } = useI18n()
const emit = defineEmits(['back'])

const KEY = 'qdu_2048_v1'

function newState() {
  const st = { board: new Array(16).fill(0), score: 0, best: 0, over: false, won: false, undo: null }
  addTile(st)
  addTile(st)
  return st
}

function loadState() {
  const saved = getJson(KEY, null)
  if (!saved || !Array.isArray(saved.board) || saved.board.length !== 16) return newState()
  const board = saved.board.map((v) => (Number.isFinite(Number(v)) && Number(v) > 0 ? Number(v) : 0))
  return {
    board,
    score: Math.max(0, Number(saved.score) || 0),
    best: Math.max(0, Number(saved.best) || 0),
    over: !!saved.over,
    won: !!saved.won,
    undo: saved.undo && Array.isArray(saved.undo.board) && saved.undo.board.length === 16
      ? { board: saved.undo.board.slice(), score: Math.max(0, Number(saved.undo.score) || 0) }
      : null
  }
}

const state = ref(loadState())
const askRestart = ref(false)
let touchStart = null

const best = computed(() => Math.max(state.value.best, state.value.score))
const tiles = computed(() => state.value.board.map((v, i) => ({ i, v, t: v ? g2048Tile(v) : null })))

function save() {
  setJson(KEY, state.value)
}

function addTile(st) {
  const empty = []
  st.board.forEach((v, i) => { if (!v) empty.push(i) })
  if (!empty.length) return false
  const i = empty[Math.floor(Math.random() * empty.length)]
  st.board[i] = Math.random() < 0.9 ? 2 : 4
  return true
}

function slide(st, dir) {
  const before = st.board.slice()
  const beforeScore = st.score
  let moved = false
  const rows = []
  for (let r = 0; r < 4; r++) {
    const line = []
    for (let c = 0; c < 4; c++) {
      const idx = dir === 'left' || dir === 'right' ? r * 4 + c : c * 4 + r
      line.push(st.board[idx])
    }
    if (dir === 'right' || dir === 'down') line.reverse()
    const vals = line.filter((x) => x)
    const out = []
    for (let i = 0; i < vals.length; i++) {
      if (i < vals.length - 1 && vals[i] === vals[i + 1]) {
        const nv = vals[i] * 2
        out.push(nv)
        st.score += nv
        if (nv >= 2048) st.won = true
        i++
      } else {
        out.push(vals[i])
      }
    }
    while (out.length < 4) out.push(0)
    if (dir === 'right' || dir === 'down') out.reverse()
    rows.push(out)
  }
  for (let r = 0; r < 4; r++) {
    for (let c = 0; c < 4; c++) {
      const idx = dir === 'left' || dir === 'right' ? r * 4 + c : c * 4 + r
      st.board[idx] = rows[r][c]
    }
  }
  for (let i = 0; i < 16; i++) if (st.board[i] !== before[i]) moved = true
  if (!moved) {
    st.board = before
    st.score = beforeScore
    return false
  }
  st.undo = { board: before, score: beforeScore }
  return true
}

function canMove(st) {
  if (st.board.some((v) => !v)) return true
  for (let r = 0; r < 4; r++) {
    for (let c = 0; c < 4; c++) {
      const v = st.board[r * 4 + c]
      if (c < 3 && v === st.board[r * 4 + c + 1]) return true
      if (r < 3 && v === st.board[(r + 1) * 4 + c]) return true
    }
  }
  return false
}

function move(dir) {
  const st = state.value
  if (st.over) return
  if (!slide(st, dir)) return
  addTile(st)
  if (!canMove(st)) {
    st.over = true
    if (st.score > st.best) st.best = st.score
  }
  if (st.score > st.best) st.best = st.score
  state.value = { ...st }
  save()
}

function undo() {
  const st = state.value
  if (!st.undo) return
  state.value = {
    ...st,
    board: st.undo.board.slice(),
    score: st.undo.score,
    undo: null,
    over: false
  }
  save()
}

function restart() {
  state.value = newState()
  askRestart.value = false
  save()
}

function onKey(e) {
  const map = { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right' }
  const dir = map[e.key]
  if (!dir) return
  e.preventDefault()
  move(dir)
}

function onTouchStart(e) {
  const p = e.touches && e.touches[0]
  if (!p) return
  touchStart = { x: p.clientX, y: p.clientY }
}

function onTouchEnd(e) {
  if (!touchStart) return
  const p = e.changedTouches && e.changedTouches[0]
  if (!p) return
  const dx = p.clientX - touchStart.x
  const dy = p.clientY - touchStart.y
  touchStart = null
  if (Math.abs(dx) < 24 && Math.abs(dy) < 24) return
  move(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up'))
}

onMounted(() => {
  window.addEventListener('keydown', onKey)
})
onBeforeUnmount(() => {
  window.removeEventListener('keydown', onKey)
})
</script>

<template>
  <div class="view-top">
    <button class="back-btn" @click="emit('back')">{{ t('common.back') }}</button>
    <div class="view-title">{{ t('campus2048.title') }}</div>
    <div class="view-sub">{{ t('campus2048.subFull') }}</div>
  </div>

  <div class="g2048-top">
    <div class="g2048-score">
      <span>{{ t('campus2048.score') }}</span>
      <b>{{ state.score }}</b>
    </div>
    <div class="g2048-score">
      <span>{{ t('campus2048.best') }}</span>
      <b>{{ best }}</b>
    </div>
    <button class="btn ghost g2048-undo" :disabled="!state.undo" @click="undo">{{ t('campus2048.undo') }}</button>
    <button class="btn ghost g2048-undo" @click="askRestart = true">{{ t('campus2048.restart') }}</button>
  </div>

  <div
    class="g2048-board"
    @touchstart.passive="onTouchStart"
    @touchend.passive="onTouchEnd"
  >
    <div
      v-for="cell in tiles"
      :key="cell.i"
      class="g2048-cell"
      :class="{ empty: !cell.v, 'is-big': cell.v >= 128 }"
      :style="cell.v ? { background: cell.t.bg, color: cell.t.fg } : null"
    >
      <template v-if="cell.v">
        <span class="g2048-emoji">{{ cell.t.e }}</span>
        <span class="g2048-name">{{ cell.t.n }}</span>
        <span class="g2048-num">{{ cell.v }}</span>
      </template>
    </div>
  </div>

  <div v-if="state.over" class="panel g2048-over">
    <div class="go-emoji">{{ state.won ? '🏅' : '🌙' }}</div>
    <div class="go-title">{{ state.won ? t('campus2048.winTitle') : t('campus2048.overTitle') }}</div>
    <div class="go-desc">{{ t('campus2048.finalScore', { score: state.score, best: best }) }}</div>
    <button class="btn accent" style="margin-top:12px;" @click="restart">{{ t('campus2048.playAgain') }}</button>
  </div>

  <div class="g2048-pad">
    <button :aria-label="t('campus2048.up')" @click="move('up')">↑</button>
    <div>
      <button :aria-label="t('campus2048.left')" @click="move('left')">←</button>
      <button :aria-label="t('campus2048.down')" @click="move('down')">↓</button>
      <button :aria-label="t('campus2048.right')" @click="move('right')">→</button>
    </div>
  </div>

  <div class="g2048-hint">{{ t('campus2048.hint') }}</div>

  <div class="panel g2048-chain">
    <div class="g2048-chain-title">{{ t('campus2048.chainTitle') }}</div>
    <div class="g2048-chain-list">
      <span v-for="tile in G2048" :key="tile.v" class="g2048-chain-item" :style="{ background: tile.bg, color: tile.fg }">
        {{ tile.e }} {{ tile.n }}
      </span>
    </div>
  </div>

  <div v-if="askRestart" class="overlay" @click.self="askRestart = false">
    <div class="overlay-card">
      <div class="overlay-title">{{ t('campus2048.restartTitle') }}</div>
      <div class="overlay-text">{{ t('campus2048.restartConfirm') }}</div>
      <div class="overlay-actions">
        <button class="btn ghost" @click="askRestart = false">{{ t('campus2048.cancel') }}</button>
        <button class="btn accent" @click="restart">{{ t('campus2048.restartYes') }}</button>
      </div>
    </div>
  </div>
</template>

<style scoped>
.g2048-top { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
.g2048-score {
  display: flex;
  flex-direction: column;
  align-items: center;
  min-width: 62px;
  padding: 7px 10px;
  border-radius: 10px;
  background: var(--soft-fg);
  border: 1px solid var(--border);
}
.g2048-score span { font-size: 10px; color: var(--text-light); }
.g2048-score b { font-size: 18px; color: var(--primary); line-height: 1.2; }
.g2048-undo { padding: 8px 12px; font-size: 12px; }
.g2048-board {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 7px;
  margin-top: 12px;
  padding: 9px;
  border-radius: 16px;
  background: var(--bar);
  border: 1px solid var(--border);
  touch-action: none;
  user-select: none;
}
.g2048-cell {
  position: relative;
  aspect-ratio: 1;
  border-radius: 10px;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 1px;
  overflow: hidden;
  transition: background 0.12s;
}
.g2048-cell.empty { background: var(--soft-fg); opacity: 0.55; }
.g2048-emoji { font-size: 18px; line-height: 1; }
.g2048-name { font-size: 10px; font-weight: 800; line-height: 1.2; }
.g2048-num { font-size: 9px; opacity: 0.65; line-height: 1; }
.g2048-cell.is-big .g2048-emoji { font-size: 21px; }
.g2048-cell.is-big .g2048-name { font-size: 11px; }
.g2048-pad { margin-top: 12px; display: flex; flex-direction: column; align-items: center; gap: 6px; }
.g2048-pad > div { display: flex; gap: 6px; }
.g2048-pad button {
  width: 54px;
  height: 40px;
  border-radius: 10px;
  border: 1px solid var(--border);
  background: var(--card);
  color: var(--text);
  font-size: 17px;
  cursor: pointer;
}
.g2048-pad button:active { background: var(--primary-soft); }
.g2048-hint { margin-top: 10px; text-align: center; font-size: 11px; color: var(--text-light); line-height: 1.8; }
.g2048-over { margin-top: 12px; text-align: center; padding: 20px; }
.go-emoji { font-size: 38px; line-height: 1.1; }
.go-title { margin-top: 5px; font-size: 17px; font-weight: 900; }
.go-desc { margin-top: 5px; font-size: 12px; color: var(--text-sub); }
.g2048-chain { margin-top: 14px; }
.g2048-chain-title { font-size: 13px; font-weight: 800; margin-bottom: 9px; }
.g2048-chain-list { display: flex; flex-wrap: wrap; gap: 6px; }
.g2048-chain-item { font-size: 10px; padding: 3px 8px; border-radius: 999px; font-weight: 700; }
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
</style>
