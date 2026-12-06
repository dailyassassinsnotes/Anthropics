import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import {install} from './install-ghost-project.mjs'
test('both native hosts receive the same skills without overwriting project files',()=>{
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),'ghost-project-'))
  try{
    fs.mkdirSync(path.join(dir,'.claude','skills','ghost'),{recursive:true})
    fs.writeFileSync(path.join(dir,'.claude','skills','ghost','SKILL.md'),'user version')
    const results=install(dir)
    const expected=fs.readdirSync(new URL('../Mods/GhostCodex/skills/',import.meta.url),{withFileTypes:true}).filter(x=>x.isDirectory()).map(x=>x.name).sort()
    assert.equal(results.length,expected.length*2)
    for(const host of ['.agents','.claude'])assert.deepEqual(fs.readdirSync(path.join(dir,host,'skills')).sort(),expected)
    assert.ok(fs.existsSync(path.join(dir,'.agents','skills','ghost-trust','SKILL.md')))
    assert.ok(fs.existsSync(path.join(dir,'.claude','skills','ghost-design-system','SKILL.md')))
    assert.ok(fs.existsSync(path.join(dir,'.agents','skills','ghost-product','SKILL.md')))
    assert.ok(fs.existsSync(path.join(dir,'.claude','skills','ghost-prompt-lab','SKILL.md')))
    assert.ok(fs.existsSync(path.join(dir,'.agents','skills','ghost-procedural-studio','SKILL.md')))
    assert.ok(fs.existsSync(path.join(dir,'.claude','skills','ghost-site-blueprint','SKILL.md')))
    assert.ok(fs.existsSync(path.join(dir,'.agents','skills','ghost-connector-contract','SKILL.md')))
    assert.ok(fs.existsSync(path.join(dir,'.claude','skills','ghost-artifact-production','SKILL.md')))
    assert.equal(fs.readFileSync(path.join(dir,'.claude','skills','ghost','SKILL.md'),'utf8'),'user version')
    assert.ok(fs.existsSync(path.join(dir,'.agents','skills','ghost','references','mastery.md')))
    assert.ok(install(dir).every(x=>x.status==='existing (unchanged)'))
  }finally{fs.rmSync(dir,{recursive:true,force:true})}
})
