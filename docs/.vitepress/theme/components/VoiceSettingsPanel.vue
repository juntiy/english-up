<script setup lang="ts">
import { onMounted, ref } from 'vue'

const props = withDefaults(defineProps<{
  title?: string
  sample?: string
}>(), { title: '🔊 发音设置（默认女声 · 慢速）', sample: 'I see a rabbit.' })

const host = ref<HTMLElement | null>(null)

onMounted(() => {
  const v = (window as any).EnglishUpVoice
  if (v && host.value) v.mount(host.value, { title: props.title, sample: props.sample })
})
</script>

<template>
  <div ref="host" class="voice-settings-host"></div>
</template>
