/**
 * 贴吧小应用入口：把完整版挂载到指定容器。
 * 贴吧版通过 window.QDUAdventureFull.mount(el, { onBack }) 调用。
 */
import { createApp } from 'vue'
import DetailGame from './components/adventure/DetailGame.vue'

let app = null

function mount(el, opts) {
  if (!el) return
  unmount()
  const options = opts || {}
  app = createApp(DetailGame, {
    backLabel: options.backLabel || '返回游戏角',
    standalone: true,
    onBack: typeof options.onBack === 'function' ? options.onBack : () => {}
  })
  app.mount(el)
}

function unmount() {
  if (app) {
    try { app.unmount() } catch { /* noop */ }
    app = null
  }
}

if (typeof window !== 'undefined') {
  window.QDUAdventureFull = { mount, unmount }
}

export { mount, unmount }
