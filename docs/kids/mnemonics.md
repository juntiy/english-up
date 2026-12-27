# 少儿 · 字母嵌入助记与字素掌握度

这是 `kids-week1` 材料包第 ⑤⑥ 项改进在网站上的落地页：把「错词归因到字素」和「字母嵌入图片助记 + 渐隐」接进了原有的进度系统。

<VoiceSettingsPanel sample="snake" />

<MnemonicWall />

## 为什么这么改

**⑤ 掌握度模型**：原来的 SRS 只记整词的「认识 / 模糊 / 不熟」，一个 `pen` 读错，看不出卡在 `/p/`、`/e/` 还是 `/n/`。现在每次复习都会把词按字素切开：

- 答对 → 词内每个字素各记一次正确；
- 答错 → **只把主因记到一个字素**（最新引入 + 历史最弱），其余字素只记曝光，不连带扣分；
- 掌握度 = `0.6 × (correct+1)/(attempts+2) + 0.4 × min(streak,5)/5`，连对不足不许直接进入「已掌握」。

于是明天该复习的不是「整个错词」，而是**那个具体音**，并自动推出只含已学 GPC 的复习卡。

**⑥ 字母嵌入助记**：参考 `angspos/fade-readers` 与 Ehri 的 letter-embedded picture mnemonics，把助记图裁进字母字形内部（`s` 里盘着蛇、`a` 的肚子里有蚂蚁）。图片是脚手架，掌握度升高就按 `1.00 → 0.55 → 0.25 → 0` 淡出，最终只剩普通墨字，避免孩子只看图不看字母。

> ⚠️ 助记词（`snake` / `ant` / `tiger` …）只用于联想首音，**不进入拼读材料、AI 白名单或周六验收词**——它们大多本身含还没教过的字素。

## 数据在哪

唯一真相源仍是 `kids-week1/data/gpc-scope.json`（字素→音→引入周）与 `mnemonic-fade-rules.json`（渐隐阶梯）。网站里的 `docs/.vitepress/theme/data/` 由 `data/build_mnemonics.py --sync` 同步而来，`useGpcMastery.ts` 与 `gpc_mastery.py` 用同一套公式，导出的进度 JSON 两边可互相读取。

进度写入 `localStorage` 的 `english-up-progress-v1`，新增 `gpcMastery` 字段，旧存档导入时会自动补默认值，不会丢数据。

## 配套文件

`kids-week1/mnemonics-demo.html` 是可离线打开的单文件演示（滑块预览渐隐、点卡片听助记词、✓/✗ 真实更新掌握度）；`assets/mnemonics/*.svg` 是 19 张可打印的静态助记卡。
