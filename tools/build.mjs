import { build } from 'esbuild'
import { readFileSync as read, writeFileSync, mkdirSync } from 'node:fs'
const result = await build({
  entryPoints: ['src/game.js'],
  bundle: true,
  minify: true,
  format: 'iife',
  target: 'es2022',
  write: false,
  loader: { '.bin': 'binary' },
})
const license = read('node_modules/three/LICENSE', 'utf8')
const script = result.outputFiles[0].text.replace(/<\/script/gi, '<\\/script')
const html = read('src/index.html', 'utf8').replace(
  '<!--game-->',
  () => `<!-- Three.js\n${license} -->\n<script>${script}</script>`,
)
writeFileSync('Good Morning Larch.html', html)
mkdirSync('docs', { recursive: true })
writeFileSync('docs/index.html', html)
