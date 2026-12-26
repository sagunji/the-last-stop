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
const licenses = [
  'node_modules/three/LICENSE',
  'assets/fonts/fraunces-OFL.txt',
  'assets/fonts/nunito-OFL.txt',
]
  .map((path) => read(path, 'utf8'))
  .join('\n')
const script = result.outputFiles[0].text.replace(/<\/script/gi, '<\\/script')
const html = read('src/index.html', 'utf8')
  .replace(
    /\.\.\/(assets\/fonts\/[\w-]+\.woff2)/g,
    (_, file) => `data:font/woff2;base64,${read(file, 'base64')}`,
  )
  .replace('<!--game-->', () => `<!-- Three.js\n${licenses} -->\n<script>${script}</script>`)
writeFileSync('Good Morning Larch.html', html)
mkdirSync('docs', { recursive: true })
writeFileSync('docs/index.html', html)
