/**
 * 贴吧小应用 · 青大奇遇记完整版独立构建
 * ---------------------------------------------------------------------------
 * 把 Vue 组件打成 IIFE，挂到 window.QDUAdventureFull，由贴吧版单文件应用调用。
 * CSS 会被单独抽出，贴吧构建脚本按文件名顺序内联。
 */
import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'

export default defineConfig({
  plugins: [vue()],
  // 贴吧单文件不是 Node 环境；Vue 运行时里的 process.env.NODE_ENV 必须在构建期替换掉
  define: { 'process.env.NODE_ENV': '"production"' },
  build: {
    outDir: 'tieba-dist',
    emptyOutDir: true,
    cssCodeSplit: false,
    minify: 'esbuild',
    lib: {
      entry: 'src/tieba-adventure-entry.js',
      name: 'QDUAdventureFull',
      formats: ['iife'],
      fileName: () => 'qdu-adventure.js'
    }
  }
})
