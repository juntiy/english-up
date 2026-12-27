import DefaultTheme from 'vitepress/theme'
import type { Theme } from 'vitepress'
import WordFamilyCard from './components/WordFamilyCard.vue'
import WordFamilyLibrary from './components/WordFamilyLibrary.vue'
import LearningCenter from './components/LearningCenter.vue'
import DailyDrill from './components/DailyDrill.vue'
import Quiz from './components/Quiz.vue'
import MnemonicCard from './components/MnemonicCard.vue'
import MnemonicWall from './components/MnemonicWall.vue'
import TopicSpread from './components/TopicSpread.vue'
import VoiceSettingsPanel from './components/VoiceSettingsPanel.vue'

export default {
  extends: DefaultTheme,
  enhanceApp({ app }) {
    // 全局注册组件，所有页面均可直接使用
    app.component('WordFamilyCard', WordFamilyCard)
    app.component('WordFamilyLibrary', WordFamilyLibrary)
    app.component('LearningCenter', LearningCenter)
    app.component('DailyDrill', DailyDrill)
    app.component('Quiz', Quiz)
    app.component('MnemonicCard', MnemonicCard)
    app.component('MnemonicWall', MnemonicWall)
    app.component('TopicSpread', TopicSpread)
    app.component('VoiceSettingsPanel', VoiceSettingsPanel)

    // 离线工具箱是 public 下的独立静态页，没有对应的 Markdown 路由。
    // VitePress 的全局点击拦截会把同源 .html 链接当成 SPA 路由从而显示 404；
    // 捕获阶段补 target 属性（包括自动生成的上一页/下一页翻页链接）让浏览器直接打开。
    if (typeof document !== 'undefined') {
      document.addEventListener('click', (e) => {
        const el = e.target
        if (!(el instanceof Element)) return
        const a = el.closest('a[href]')
        if (!a || a.hasAttribute('target') || a.hasAttribute('download')) return
        const url = new URL(a.getAttribute('href')!, location.href)
        const labsPrefix = import.meta.env.BASE_URL + 'labs/'
        if (
          url.origin === location.origin &&
          url.pathname.startsWith(labsPrefix) &&
          url.pathname.endsWith('.html')
        ) {
          a.setAttribute('target', '_self')
        }
      }, true)
    }
  },
} satisfies Theme
