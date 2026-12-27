<script setup lang="ts">
import { computed } from 'vue'
import mnemonics from '../data/letter-mnemonics.json'
import { useGpcMastery } from '../composables/useGpcMastery'
import { speakWord } from '../composables/useSpeech'

const props = withDefaults(defineProps<{
  g: string
  interactive?: boolean
  compact?: boolean
}>(), { interactive: false, compact: false })

const { statOf, fadeOf, observe } = useGpcMastery()
const item = computed(() => mnemonics.items.find((x) => x.g === props.g))
const stat = computed(() => statOf(props.g))
const fade = computed(() => fadeOf(props.g))
const cid = computed(() => 'mnc-clip-' + props.g.replace(/[^a-z0-9]/gi, '-'))
const gid = computed(() => 'mnc-grad-' + props.g.replace(/[^a-z0-9]/gi, '-'))
const letter = computed(() => props.g.length === 1 ? props.g : props.g)
const size = computed(() => props.g.length === 1 ? 165 : 96)
const vowel = computed(() => item.value?.tone === 'vowel')
const c1 = computed(() => vowel.value ? '#f97316' : '#2563eb')
const c2 = computed(() => vowel.value ? '#fb923c' : '#60a5fa')
const stroke = computed(() => vowel.value ? '#c2410c' : '#1d4ed8')

const statusLabel: Record<string, string> = { learning: '学习中', fading: '渐隐中', mastered: '已掌握' }

function speak() {
  if (item.value) speakWord(item.value.word)
}

function mark(q: number) { observe(props.g, q, Math.max(1, stat.value.w), '助记卡自评') }
</script>

<template>
  <div v-if="item" class="mnc" :class="{ compact }">
    <svg viewBox="0 0 200 224" role="img" :aria-label="`${g} ${item.word}`" @click="speak">
      <defs>
        <clipPath :id="cid">
          <text x="100" y="160" text-anchor="middle" :font-size="size" font-weight="800" font-family="Arial, Helvetica, sans-serif">{{ letter }}</text>
        </clipPath>
        <linearGradient :id="gid" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" :stop-color="c1" />
          <stop offset="1" :stop-color="c2" />
        </linearGradient>
      </defs>
      <rect x="0" y="0" width="200" height="224" rx="18" fill="#fff" stroke="#e2e8f0" stroke-width="2" />
      <g :clip-path="`url(#${cid})`">
        <rect x="0" y="0" width="200" height="190" :fill="`url(#${gid})`" opacity="0.28" />
        <g :style="{ opacity: fade }" class="mnc-pic">
          <rect x="0" y="0" width="200" height="190" :fill="`url(#${gid})`" opacity="0.85" />
          <text x="100" y="132" text-anchor="middle" font-size="82">{{ item.emoji }}</text>
        </g>
      </g>
      <text x="100" y="160" text-anchor="middle" :font-size="size" font-weight="800"
            font-family="Arial, Helvetica, sans-serif" fill="none" :stroke="stroke"
            stroke-width="2.4" paint-order="stroke">{{ letter }}</text>
      <text x="100" y="203" text-anchor="middle" font-size="17" font-weight="700"
            :fill="stroke" font-family="Arial, Helvetica, sans-serif">{{ item.p }} · {{ item.word }}</text>
    </svg>
    <div class="mnc-meta">
      <span class="mnc-badge">{{ statusLabel[stat.status] }}</span>
      <span>掌握度 {{ stat.mastery.toFixed(2) }} · 图 {{ fade.toFixed(2) }}</span>
    </div>
    <div v-if="interactive" class="mnc-btns">
      <button class="ok" @click="mark(3)">✓ 读对</button>
      <button class="no" @click="mark(1)">✗ 读错</button>
    </div>
    <p v-if="!compact" class="mnc-hint">{{ item.emoji }} {{ item.cn }} · {{ item.shape }} · 第 {{ item.w }} 周引入</p>
  </div>
</template>

<style scoped>
.mnc { width: 100%; max-width: 210px; font-family: system-ui, -apple-system, "Segoe UI", sans-serif; text-align: center; }
.mnc svg { width: 100%; height: auto; display: block; cursor: pointer; }
.mnc svg:hover { filter: drop-shadow(0 6px 16px rgba(15,23,42,.12)); }
.mnc-pic { transition: opacity .45s ease; }
.mnc-meta { display: flex; justify-content: center; align-items: center; gap: 8px; font-size: 12px; color: #64748b; margin-top: 4px; }
.mnc-badge { background: #eff6ff; color: #1d4ed8; border-radius: 999px; padding: 2px 9px; font-weight: 700; }
.mnc-btns { display: flex; gap: 6px; margin-top: 8px; }
.mnc-btns button { flex: 1; border: 1px solid #e2e8f0; background: #f8fafc; border-radius: 8px; padding: 5px 0; font-size: 12px; cursor: pointer; font-family: inherit; }
.mnc-btns .ok { color: #15803d; } .mnc-btns .no { color: #b91c1c; }
.mnc-btns button:hover { background: #eef2ff; }
.mnc-hint { font-size: 11px; color: #94a3b8; line-height: 1.6; margin: 6px 0 0; }
.mnc.compact .mnc-hint { display: none; }
</style>
