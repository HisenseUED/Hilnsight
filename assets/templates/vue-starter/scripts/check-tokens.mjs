#!/usr/bin/env node
// Token 机检：扫描 src 下业务代码里的「裸颜色值」（样式里直接写死的 #hex / rgb() / rgba()）。
// 目标是防止样式绕过 Pangea 变量；不是逐字符地禁止源码里出现 # 或 rgb。
//
// 允许例外：
//  - styles/ 下 token 定义文件、theme/ 下 ECharts 调色盘（色值事实源）。
//  - 行尾 / 整行注释里的 hex（注释只是说明，不是真正生效的样式）。
//  - var(--token, #fallback) 里的回退值（已走变量，fallback 仅兜底）。
//  - color-mix(...) 里的参数（已是基于变量的派生色）。
//  - .ts/.js 里出现在字符串中的色值（如 ECharts 导出 backgroundColor:'#fff'，属逻辑参数非样式）。
//  - 语法高亮等「语义色板」允许在组件内用专用 token（见 design-tokens.md 语法色一节）。
// 事实源：skill references/theme/design-tokens.md

import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join, extname } from 'node:path'
import { fileURLToPath } from 'node:url'

// 用 fileURLToPath 而非 URL.pathname：路径含空格/中文时 pathname 会 URL 编码导致 ENOENT
const ROOT = fileURLToPath(new URL('../src', import.meta.url))
const EXTS = new Set(['.vue', '.ts', '.scss', '.css'])

const ALLOW = [
  'styles/tokens.scss',
  'styles/element-pangea-theme.scss',
  'theme/echarts-pangea.ts',
]

const HEX = /#[0-9a-fA-F]{3,8}\b/
const RGB = /\brgba?\(/

// 去掉注释片段：行内 /* */、HTML <!-- -->、行尾 //（简单处理，覆盖本项目注释风格）
function stripComments(line) {
  let s = line.replace(/\/\*.*?\*\//g, '') // 行内 /* */
  s = s.replace(/<!--.*?-->/g, '') // 行内 HTML 注释
  const slash = s.indexOf('//')
  if (slash >= 0) s = s.slice(0, slash) // 行尾 //
  return s
}

// 去掉 var(--x, fallback) 的 fallback 段：把 var(...) 整体移除，fallback 里的色值不算裸色
function stripVarFallback(line) {
  return line.replace(/var\([^)]*\)/g, '')
}

// 去掉 color-mix(...) 整体：其参数是基于变量的派生
function stripColorMix(line) {
  return line.replace(/color-mix\([^)]*\)/gi, '')
}

// .ts/.js：去掉字符串字面量（色值出现在字符串里属逻辑参数，如导出背景色）
function stripStringLiterals(line) {
  return line.replace(/'[^']*'/g, '').replace(/"[^"]*"/g, '').replace(/`[^`]*`/g, '')
}

function walk(dir) {
  const out = []
  for (const name of readdirSync(dir)) {
    const full = join(dir, name)
    if (statSync(full).isDirectory()) out.push(...walk(full))
    else if (EXTS.has(extname(name))) out.push(full)
  }
  return out
}

let violations = 0
for (const file of walk(ROOT)) {
  const rel = file.slice(ROOT.length + 1)
  if (ALLOW.some((a) => rel.endsWith(a))) continue
  const lines = readFileSync(file, 'utf8').split('\n')
  lines.forEach((raw, i) => {
    const trimmed = raw.trim()
    if (trimmed.startsWith('//') || trimmed.startsWith('*') || trimmed.startsWith('/*')) return
    // 逐步剥离「允许写色值」的语法后再判定
    let s = stripComments(raw)
    s = stripVarFallback(s)
    s = stripColorMix(s)
    // 字符串字面量里的色值属逻辑参数（如 ECharts 导出 backgroundColor:'#fff'），
    // .vue 的 <script> 段与 .ts 同样可能出现，故统一剥离（CSS 声明不用引号包色值，不受影响）
    s = stripStringLiterals(s)
    if (HEX.test(s) || RGB.test(s)) {
      console.error(`  ${rel}:${i + 1}  ${trimmed}`)
      violations++
    }
  })
}

if (violations > 0) {
  console.error(`\n✗ check:tokens 失败：发现 ${violations} 处裸颜色值。请改用 Pangea 变量（见 design-tokens.md）。`)
  process.exit(1)
}
console.log('✓ check:tokens 通过：业务代码未发现裸颜色值。')
