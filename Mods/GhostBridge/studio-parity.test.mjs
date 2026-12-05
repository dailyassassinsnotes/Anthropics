import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
const read = name => readFileSync(new URL(name,import.meta.url),'utf8')
const html=read('./index.html')
const manifest=JSON.parse(read('./qa/sidebar-icon-reference.json'))
test('equivalent sidebar icons exactly match pinned reference geometry and SVG attributes',()=>{
  for(const [route,{svg}] of Object.entries(manifest.routes)){
    const link=html.match(new RegExp('<a\\b[^>]*data-route="'+route+'"[^>]*>[^]*?</a>'))?.[0]
    assert.ok(link?.includes(svg),route)
  }
  assert.match(html,/data-route="draft-heading"/)
  assert.match(html,/GHOST<small>Management center/)
})
test('profile selector is wired to request and defaults to automatic',()=>{
  const select=html.match(/<select id="optimization-profile">([^]*?)<\/select>/)?.[1]
  assert.ok(select?.startsWith('<option value="automatic">'))
  assert.equal((select.match(/<option /g)||[]).length,12)
  assert.match(read('./app.mjs'),/profile: \$\('optimization-profile'\)\.value/)
})
