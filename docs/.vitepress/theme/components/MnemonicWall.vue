<script setup lang="ts">
import { computed, ref } from 'vue'
import mnemonics from '../data/letter-mnemonics.json'
import MnemonicCard from './MnemonicCard.vue'
import { useGpcMastery } from '../composables/useGpcMastery'

const { state, recommend, weakGpcs } = useGpcMastery()
const week = ref(4)
const items = mnemonics.items
const shown = computed(() => items.filter((x) => x.w <= week.value))
const recs = computed(() => { state.value.gpcMastery; return recommend(week.value, 3, 4) })
const weak = computed(() => { state.value.gpcMastery; return weakGpcs(week.value, 4) })
const total = computed(() => { state.value.gpcMastery; return Object.keys(state.value.gpcMastery?.gpc || {}).length })
const history = computed(() => state.value.gpcMastery?.history?.length || 0)
</script>

<template>
  <div class="wall">
    <div class="bar">
      <span>按第 <b>{{ week }}</b> 周进度显示</span>
      <input type="range" min="1" max="4" step="1" v-model.number="week" />
      <span class="stat">已记录 {{ total }} 个字素 · {{ history }} 次练习</span>
    </div>

    <h3>🖼️ 字母嵌入助记卡（{{ shown.length }} 张）</h3>
    <p class="tip">图片被裁进字母字形内部。点卡片听助记词、抽首音；读对几次后图片会自己淡出去，最后只剩普通字母。助记词只用于联想，<b>不参与拼读和验收</b>。</p>
    <div class="grid">
      <MnemonicCard v-for="it in shown" :key="it.g" :g="it.g" interactive />
    </div>

    <h3>🧬 今日该练的字素（按掌握度排序）</h3>
    <p class="tip">错词不会让词里所有字母一起扣分：每次答错只归到一个「主因」字素（最新引入 + 历史最弱），下面据此推复习卡。</p>
    <table class="tbl">
      <thead><tr><th>字素</th><th>音</th><th>掌握度</th><th>状态</th><th>推荐复习卡（只含已学音）</th></tr></thead>
      <tbody>
        <tr v-for="(r, i) in recs" :key="r.g">
          <td><b>{{ r.g }}</b></td>
          <td>{{ r.p }}</td>
          <td>{{ r.mastery.toFixed(2) }}</td>
          <td>{{ r.status === 'mastered' ? '已掌握' : r.status === 'fading' ? '渐隐中' : '学习中' }}</td>
          <td><code v-for="c in r.cards" :key="c.word">{{ c.word }}</code></td>
        </tr>
      </tbody>
    </table>
    <p class="tip">当前最弱四个：{{ weak.map((x: any) => `${x.g} ${x.p} (${x.mastery.toFixed(2)})`).join(' · ') }}。切换周次或点击卡片上的 ✓/✗，这张表会实时重算。</p>
  </div>
</template>

<style scoped>
.wall { font-family: system-ui, -apple-system, "Segoe UI", sans-serif; margin: 1.4rem 0; }
.bar { display: flex; align-items: center; gap: 14px; flex-wrap: wrap; background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 12px; padding: 12px 16px; font-size: 14px; }
.bar input { flex: 1; min-width: 180px; accent-color: #2563eb; }
.stat { color: #64748b; font-size: 13px; }
h3 { font-size: 17px; margin: 26px 0 6px; }
.tip { color: #64748b; font-size: 13px; line-height: 1.75; margin: 0 0 14px; }
.grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(170px, 1fr)); gap: 16px; }
.tbl { width: 100%; border-collapse: collapse; font-size: 13px; }
.tbl th, .tbl td { border: 1px solid #e2e8f0; padding: 7px 10px; text-align: left; }
.tbl th { background: #f1f5f9; }
.tbl code { display: inline-block; background: #eff6ff; color: #1d4ed8; border-radius: 5px; padding: 1px 6px; margin: 2px 4px 2px 0; }
</style>
