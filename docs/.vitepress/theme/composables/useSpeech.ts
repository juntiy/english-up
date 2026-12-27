/**
 * 少儿点读发音的统一入口。
 * 真正的发音人/语速/音调逻辑在 docs/public/english-up-voice.js
 * （由 kids-week1/data/english-up-voice.js 同步而来，是唯一真相源）。
 * 这里只做一层薄封装 + 脚本尚未加载时的兜底。
 */
export function speakWord(text: string) {
  if (typeof window === 'undefined' || !text) return
  const voice = (window as any).EnglishUpVoice
  if (voice) { voice.speak(text); return }

  if (!('speechSynthesis' in window) || !window.SpeechSynthesisUtterance) return
  const u = new SpeechSynthesisUtterance(text)
  u.lang = 'en-US'
  u.rate = 0.70
  const en = window.speechSynthesis.getVoices().filter((v) => /^en([-_]|$)/i.test(v.lang))
  const female = en.find((v) => /female|zira|aria|jenny|samantha|google us english/i.test(v.name))
  if (female) { u.voice = female; u.lang = female.lang }
  window.speechSynthesis.cancel()
  window.speechSynthesis.speak(u)
}
