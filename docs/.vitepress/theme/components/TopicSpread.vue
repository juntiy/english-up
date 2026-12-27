<script setup lang="ts">
import { computed, ref } from 'vue'
import data from '../data/topic-spreads.json'
import { speakWord } from '../composables/useSpeech'

const weeks = data.weeks
const current = ref(1)
const showCn = ref(false)
const played = ref('')

const week = computed(() => weeks.find((w: any) => w.week === current.value) || weeks[0])
const total = computed(() => week.value.spreads.reduce((n: number, s: any) => n + s.items.length, 0))
const nDec = computed(() => week.value.decodable.length)
const nListen = computed(() => week.value.listening.length)
const nSight = computed(() => week.value.sight.length)

const statusLabel: Record<string, string> = {
  decodable: '可解码', sight: '整体认读', violation: '看图听说',
}

function speak(word: string, id: string) {
  played.value = id
  speakWord(word)
}
</script>

<template>
  <div class="ts-wrap">
    <div class="ts-bar">
      <div class="ts-tabs">
        <button v-for="w in weeks" :key="w.week" class="ts-tab"
                :class="{ on: current === w.week }" @click="current = w.week">
          第 {{ w.week }} 周
        </button>
      </div>
      <label class="ts-toggle">
        <input v-model="showCn" type="checkbox" /> 家长栏（显示中文）
      </label>
    </div>

    <div class="ts-lead">
      <div><span>本周语言点</span><strong>{{ week.language }}</strong></div>
      <div><span>视觉词汇</span><strong>{{ week.spreads.map((s: any) => s.cn).join(' / ') }}</strong></div>
      <div><span>能做到</span><strong>{{ week.skill }}</strong></div>
    </div>

    <p class="ts-focus">{{ week.focus }}</p>

    <div class="ts-stat">
      <span>{{ total }} 个主题词</span>
      <span class="ok">🔤 可解码 {{ nDec }}</span>
      <span class="mid">👀 整体认读 {{ nSight }}</span>
      <span class="quiet">👂 看图听说 {{ nListen }}</span>
    </div>

    <section v-for="s in week.spreads" :key="s.id" class="ts-spread">
      <div class="ts-head">
        <h3>教学跨页 · {{ s.id }} {{ s.cn }}</h3>
        <span>框架 <code>{{ week.frame }}</code></span>
      </div>
      <p class="ts-hint">点图或点词听标准音；孩子卡面只有图和英文，中文默认隐藏。编号即音频键。</p>
      <div class="ts-grid">
        <button v-for="it in s.items" :key="it.id" class="ts-card"
                :class="[it.status, { played: played === it.id }]"
                :aria-label="`${it.word}，点按发音`" @click="speak(it.word, it.id)">
          <span class="ts-id">{{ it.id }}</span>
          <span class="ts-emoji">{{ it.emoji }}</span>
          <span class="ts-word">{{ it.word }}</span>
          <span class="ts-badge">{{ statusLabel[it.status] }}</span>
          <span v-if="it.status === 'decodable'" class="ts-parts">{{ it.parts.join(' · ') }}</span>
          <span v-if="showCn" class="ts-cn">{{ it.cn }} · G{{ it.grade }}</span>
          <span v-if="it.note" class="ts-note">发音不规则：{{ it.note }}</span>
        </button>
      </div>
    </section>

    <div class="ts-foot">
      <strong>为什么大部分词标成「看图听说」</strong>
      <p>自然拼读刚起步时，主题词大多含还没教的音。它们先用图文直连和听音指图进耳朵、建立词义，
        不要求拼写；只有字素全部已学且发音规则的词，才进入读写题和万能框架。分流由
        <code>check_decodability.py</code> 按 GPC 进度表自动完成，超纲词不放宽规则、只改用法。</p>
      <p class="ts-cr">机制借鉴 DK 新视觉·人人学英语 / English for Everyone Junior；
        词、配图与例句均为本材料包自建，不含 DK 插图、词表编排或原文。</p>
    </div>
  </div>
</template>

<style scoped>
.ts-wrap { margin: 20px 0; }
.ts-bar { display: flex; align-items: center; justify-content: space-between; gap: 12px; flex-wrap: wrap; }
.ts-tabs { display: flex; gap: 6px; flex-wrap: wrap; }
.ts-tab { border: 1px solid var(--vp-c-divider, #e2e8f0); background: var(--vp-c-bg-soft, #f6f8fa);
  color: var(--vp-c-text-1, #1f2937); border-radius: 8px; padding: 6px 14px; font-size: 13px; cursor: pointer; }
.ts-tab.on { background: var(--vp-c-brand-1, #3451b2); color: #fff; border-color: var(--vp-c-brand-1, #3451b2); }
.ts-toggle { font-size: 13px; color: var(--vp-c-text-2, #57606a); display: flex; align-items: center; gap: 6px; cursor: pointer; }
.ts-lead { display: grid; grid-template-columns: repeat(auto-fit, minmax(180px, 1fr)); gap: 10px; margin-top: 16px; }
.ts-lead div { background: var(--vp-c-bg-soft, #f6f8fa); border-radius: 10px; padding: 10px 14px; }
.ts-lead span { display: block; font-size: 12px; color: var(--vp-c-text-2, #57606a); margin-bottom: 4px; }
.ts-lead strong { font-size: 14px; font-weight: 500; }
.ts-focus { font-size: 13px; color: var(--vp-c-text-2, #57606a); margin: 10px 0; }
.ts-stat { display: flex; gap: 14px; flex-wrap: wrap; font-size: 13px; padding: 10px 0;
  border-top: 1px solid var(--vp-c-divider, #e2e8f0); border-bottom: 1px solid var(--vp-c-divider, #e2e8f0); }
.ts-stat .ok { color: var(--vp-c-brand-1, #3451b2); }
.ts-stat .mid { color: #b45309; }
.ts-stat .quiet { color: var(--vp-c-text-2, #57606a); }
.ts-spread { margin-top: 22px; }
.ts-head { display: flex; align-items: baseline; justify-content: space-between; gap: 10px; flex-wrap: wrap; }
.ts-head h3 { font-size: 15px; font-weight: 500; margin: 0; }
.ts-head span { font-size: 12px; color: var(--vp-c-text-2, #57606a); }
.ts-head code, .ts-foot code { background: var(--vp-c-bg-soft, #f6f8fa); padding: 1px 5px; border-radius: 4px; font-size: 12px; }
.ts-hint { font-size: 12px; color: var(--vp-c-text-2, #57606a); margin: 6px 0 12px; }
.ts-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(118px, 1fr)); gap: 10px; }
.ts-card { position: relative; display: flex; flex-direction: column; align-items: center; gap: 4px;
  background: var(--vp-c-bg-soft, #f6f8fa); border: 1px solid var(--vp-c-divider, #e2e8f0);
  border-radius: 12px; padding: 12px 8px 10px; cursor: pointer; color: var(--vp-c-text-1, #1f2937);
  text-align: center; transition: transform .12s ease, border-color .12s ease; }
.ts-card:hover { transform: translateY(-2px); border-color: var(--vp-c-brand-1, #3451b2); }
.ts-card.played { border-color: var(--vp-c-brand-1, #3451b2); }
.ts-id { position: absolute; top: 6px; left: 8px; font-size: 10px; color: var(--vp-c-text-3, #8b949e); }
.ts-emoji { font-size: 34px; line-height: 1.3; }
.ts-word { font-size: 14px; font-weight: 500; }
.ts-badge { font-size: 11px; border-radius: 20px; padding: 1px 8px; }
.ts-card.decodable .ts-badge { background: var(--vp-c-brand-soft, #e8edfb); color: var(--vp-c-brand-1, #3451b2); }
.ts-card.sight .ts-badge { background: #fef3c7; color: #92400e; }
.ts-card.violation .ts-badge { background: var(--vp-c-bg, #fff); color: var(--vp-c-text-2, #57606a); }
.ts-parts { font-size: 10px; color: var(--vp-c-brand-1, #3451b2); letter-spacing: .5px; }
.ts-cn { font-size: 11px; color: var(--vp-c-text-2, #57606a); }
.ts-note { font-size: 10px; color: #b45309; line-height: 1.4; }
.ts-foot { margin-top: 26px; padding: 14px 16px; border-radius: 12px; background: var(--vp-c-bg-soft, #f6f8fa); }
.ts-foot strong { font-size: 14px; font-weight: 500; }
.ts-foot p { font-size: 13px; line-height: 1.7; color: var(--vp-c-text-2, #57606a); margin: 8px 0 0; }
.ts-foot .ts-cr { font-size: 12px; }
</style>
