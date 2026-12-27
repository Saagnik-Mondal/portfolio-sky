// Gives every project page a real file, so its link opens directly and survives a reload on any host.
import { copyFileSync, mkdirSync, readFileSync } from 'node:fs'

const ids = [...readFileSync('src/data/portfolio.ts', 'utf8').matchAll(/^    id: '([a-z]+)'/gm)].map((m) => m[1])
for (const id of ids) {
  mkdirSync(`dist/work/${id}`, { recursive: true })
  copyFileSync('dist/index.html', `dist/work/${id}/index.html`)
}
copyFileSync('dist/index.html', 'dist/404.html')
console.log('project pages:', ids.join(', '))
