<script setup lang="ts">
import { ref, computed } from 'vue'
import familiesData from '../../../../data/wordfamilies/l0-phonics.json'
import WordFamilyCard from './WordFamilyCard.vue'

interface Member {
  word: string
  ipa: string
  cn: string
  image?: string
  example?: string
}
interface Family {
  id?: string
  phonics: string
  sound: string
  level?: string
  group?: string
  anchor: Member
  members: Member[]
  note?: string
}

const families = familiesData as Family[]
const GROUP_CN: Record<string, string> = {
  'short-a': '短元音 /æ/',
  'short-e': '短元音 /e/',
  'short-i': '短元音 /ɪ/',
  'short-o': '短元音 /ɒ/',
  'short-u': '短元音 /ʌ/',
  'long-a': '长元音 /eɪ/ + magic e',
  'long-e': '长元音 /iː/ + magic e',
  'long-i': '长元音 /aɪ/ + magic e',
  'long-o': '长元音 /əʊ/ + magic e',
  'long-u': '长元音 /uː/ + magic e',
  blend: '辅音连缀 / 混合',
}

const groups = Array.from(new Set(families.map((f) => f.group || '其他')))
const group = ref('all')
const keyword = ref('')
const activeKey = ref(families.find((f) => f.phonics === '-eep')?.phonics || families[0].phonics)

const filtered = computed(() => {
  const kw = keyword.value.trim().toLowerCase()
  return families.filter((f) => {
    if (group.value !== 'all' && (f.group || '其他') !== group.value) return false
    if (!kw) return true
    const blob = [
      f.phonics, f.sound, f.group || '',
      f.anchor.word, f.anchor.cn,
      ...f.members.map((m) => `${m.word} ${m.cn}`),
    ].join(' ').toLowerCase()
    return blob.includes(kw)
  })
})

const active = computed(() => {
  const hit = families.find((f) => f.phonics === activeKey.value)
  return hit || filtered.value[0] || families[0]
})

function countOf(f: Family) {
  return f.members.length + 1
}

function speak(word: string) {
  if (typeof window === 'undefined') return
  const voice = (window as any).EnglishUpVoice
  if (voice && typeof voice.speak === 'function') {
    voice.speak(word)
    return
  }
  if ('speechSynthesis' in window) {
    const u = new SpeechSynthesisUtterance(word)
    u.lang = 'en-US'
    u.rate = 0.7
    window.speechSynthesis.cancel()
    window.speechSynthesis.speak(u)
  }
}
</script>

<template>
  <div class="wfl">
    <div class="wfl-bar">
      <input
        v-model="keyword"
        class="wfl-search"
        type="search"
        placeholder="搜词族 / 音 / 单词 / 中文，如 eep、cat、绵羊"
      />
      <select v-model="group" class="wfl-sel">
        <option value="all">全部 11 类</option>
        <option v-for="g in groups" :key="g" :value="g">{{ GROUP_CN[g] || g }}（{{ families.filter((f) => (f.group || '其他') === g).length }}）</option>
      </select>
      <span class="wfl-stat">显示 {{ filtered.length }} / {{ families.length }} 组</span>
    </div>

    <div v-if="filtered.length" class="wfl-grid">
      <button
        v-for="f in filtered"
        :key="f.phonics"
        type="button"
        class="wfl-item"
        :class="{ on: active.phonics === f.phonics }"
        @click="activeKey = f.phonics"
      >
        <div class="wfl-top">
          <span class="wfl-tag">{{ f.phonics }}</span>
          <span class="wfl-sound">{{ f.sound }}</span>
          <span class="wfl-num">{{ countOf(f) }} 词</span>
        </div>
        <div class="wfl-anchor">
          <span class="wfl-emoji">{{ f.anchor.image || '⭐' }}</span>
          <b>{{ f.anchor.word }}</b><span class="wfl-cn">{{ f.anchor.cn }}</span>
        </div>
        <div class="wfl-members">
          <span
            v-for="m in f.members.slice(0, 5)"
            :key="m.word"
            class="wfl-chip"
            role="button"
            tabindex="0"
            @click.stop="speak(m.word)"
            @keydown.enter.stop="speak(m.word)"
          >{{ m.word }} 🔊</span>
          <span v-if="f.members.length > 5" class="wfl-more">+{{ f.members.length - 5 }}</span>
        </div>
      </button>
    </div>
    <p v-else class="wfl-empty">没有匹配的词族，换个关键词试试。</p>

    <div class="wfl-detail">
      <h3>当前卡组：{{ active.phonics }} <span>{{ active.sound }}</span></h3>
      <p class="wfl-tip">点任意小卡翻转看例句，点单词右侧 🔊 用女声慢速跟读；词尾共同部分已标红。</p>
      <WordFamilyCard :family="active" />
    </div>
  </div>
</template>

<style scoped>
.wfl { margin: 1.2rem 0 1.6rem; font-family: system-ui, -apple-system, "Segoe UI", sans-serif; }
.wfl-bar { display: flex; gap: 10px; flex-wrap: wrap; align-items: center; margin-bottom: 14px; }
.wfl-search, .wfl-sel {
  border: 1px solid var(--vp-c-divider, #e2e8f0);
  border-radius: 10px;
  padding: 8px 12px;
  font-size: 14px;
  font-family: inherit;
  background: var(--vp-c-bg, #fff);
  color: var(--vp-c-text-1, #1e293b);
}
.wfl-search { flex: 1 1 260px; }
.wfl-stat { font-size: 13px; color: var(--vp-c-text-2, #64748b); }
.wfl-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(210px, 1fr)); gap: 10px; }
.wfl-item {
  text-align: left;
  border: 1.5px solid var(--vp-c-divider, #e2e8f0);
  border-radius: 12px;
  padding: 10px 12px;
  background: var(--vp-c-bg, #fff);
  color: var(--vp-c-text-1, #1e293b);
  cursor: pointer;
  font-family: inherit;
  transition: border-color .15s, box-shadow .15s, transform .15s;
}
.wfl-item:hover { border-color: #60a5fa; transform: translateY(-1px); }
.wfl-item.on { border-color: #3b82f6; box-shadow: 0 0 0 3px rgba(59, 130, 246, .16); background: #f8fbff; }
.wfl-top { display: flex; align-items: center; gap: 6px; margin-bottom: 7px; }
.wfl-tag { background: #3b82f6; color: #fff; padding: 2px 9px; border-radius: 999px; font-size: 12.5px; font-weight: 700; }
.wfl-sound { color: #2563eb; font-size: 12.5px; font-weight: 600; }
.wfl-num { margin-left: auto; font-size: 11.5px; color: var(--vp-c-text-2, #64748b); }
.wfl-anchor { display: flex; align-items: center; gap: 6px; font-size: 14px; }
.wfl-emoji { font-size: 20px; }
.wfl-cn { color: var(--vp-c-text-2, #64748b); font-size: 12.5px; }
.wfl-members { display: flex; gap: 5px; flex-wrap: wrap; margin-top: 8px; }
.wfl-chip {
  border: 1px solid #bfdbfe; background: #eff6ff; color: #1d4ed8;
  border-radius: 999px; padding: 2px 7px; font-size: 11.5px; cursor: pointer;
}
.wfl-chip:hover { background: #dbeafe; }
.wfl-more { font-size: 11.5px; color: var(--vp-c-text-2, #64748b); align-self: center; }
.wfl-empty { text-align: center; color: var(--vp-c-text-2, #64748b); padding: 20px 0; }
.wfl-detail {
  margin-top: 22px; padding-top: 16px;
  border-top: 1px solid var(--vp-c-divider, #e2e8f0);
}
.wfl-detail h3 { margin: 0 0 4px; font-size: 17px; }
.wfl-detail h3 span { color: #2563eb; font-size: 14px; font-weight: 600; }
.wfl-tip { font-size: 13px; color: var(--vp-c-text-2, #64748b); margin: 0 0 8px; }
</style>
