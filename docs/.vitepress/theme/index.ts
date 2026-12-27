import DefaultTheme from 'vitepress/theme'
import type { Theme } from 'vitepress'
import WordFamilyCard from './components/WordFamilyCard.vue'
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
    app.component('LearningCenter', LearningCenter)
    app.component('DailyDrill', DailyDrill)
    app.component('Quiz', Quiz)
    app.component('MnemonicCard', MnemonicCard)
    app.component('MnemonicWall', MnemonicWall)
    app.component('TopicSpread', TopicSpread)
    app.component('VoiceSettingsPanel', VoiceSettingsPanel)
  },
} satisfies Theme
