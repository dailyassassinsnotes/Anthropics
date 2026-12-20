// This module has no file, server or provider access. Only approved metrics cross the boundary.
const fail = message => { throw new TypeError(message) }
function object(value, keys) {
  if (!value || Object.getPrototypeOf(value)!==Object.prototype ||
    (keys && (Object.keys(value).length!==keys.length || keys.some(k=>!Object.hasOwn(value,k)))))
    fail('Check snapshot and mapping fields.')
}
const clean = (value,pattern) => typeof value==='string' && pattern.test(value)
const key = /^[a-zA-Z][a-zA-Z0-9_]{0,47}$/
const reserved = /^(?:constructor|prototype|password|secret|authorization|cookie|token|api_?key|access_?token)$/i
const idPattern = /^[A-Za-z0-9][A-Za-z0-9._-]{0,47}$/
export const maxBytes = 1024*1024

export function decode(bytes, limit=maxBytes) {
  if (!(bytes instanceof Uint8Array) || bytes.length>limit) fail('Oversized export.')
  try { return JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(bytes)) }
  catch { fail('Expected a UTF-8 JSON document.') }
}

export async function fingerprint(value) {
  const hash=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(JSON.stringify(value)))
  return Array.from(new Uint8Array(hash),n=>n.toString(16).padStart(2,'0')).join('')
}

export async function openSnapshot(mapping, snapshot, destination) {
  object(mapping,['schema','version','fields','destinations'])
  object(mapping.fields,['id','label','value'])
  const columns=['id','label','value'].map(k=>mapping.fields[k])
  if (mapping.schema!==1 || !clean(mapping.version,idPattern) ||
    new Set(columns).size!==3 || columns.some(k=>!clean(k,key) || reserved.test(k)))
    fail('Expected versioned, distinct, non-sensitive metric columns.')
  const permissions=mapping.destinations
  if (!Array.isArray(permissions) || new Set(permissions).size!==permissions.length ||
    permissions.some(p=>!['preview','cli','mcp','rest'].includes(p)) || !permissions.includes(destination))
    fail('Destination not approved.')
  object(snapshot,['version','rows'])
  if (mapping.version!==snapshot.version) fail('Version drift. Review the mapping before reopening.')
  if (!Array.isArray(snapshot.rows) || snapshot.rows.length<1 || snapshot.rows.length>2000)
    fail('Expected 1–2000 rows.')
  const seen=new Set()
  const rows=snapshot.rows.map((row,i)=>{
    object(row)
    const [id,label,value]=columns.map(k=>Object.hasOwn(row,k)?row[k]:undefined)
    if (!clean(id,idPattern) || seen.has(id) || !clean(label,/^[\p{L}\p{N}][\p{L}\p{N}\p{M} .,%+()&'/-]{0,39}$/u) ||
      !Number.isSafeInteger(value) || Math.abs(value)>999999999)
      fail('Duplicate ID or invalid metric at row '+(i+1)+'.')
    seen.add(id)
    return Object.freeze({id,label,value})
  })
  // Fingerprint only the approved projection. Cursors confer no additional rights.
  const revision=await fingerprint([mapping.schema,mapping.version,columns,permissions,destination,rows])
  function page(input={}) {
    object(input)
    const {limit=20,cursor}=input
    if (Object.keys(input).some(k=>!['limit','cursor'].includes(k)) || !Number.isInteger(limit) || limit<1 || limit>50)
      fail('Expected a page size of 1–50 and an optional cursor.')
    let start=0
    if (cursor!==undefined) {
      if (!clean(cursor,/^[a-f0-9]{64}\.[1-9][0-9]{0,3}$/) || !cursor.startsWith(revision+'.'))
        fail('Invalid or stale cursor.')
      start=Number(cursor.slice(65))
      if (start>=rows.length) fail('Invalid or stale cursor.')
    }
    const end=Math.min(rows.length,start+limit)
    return {revision,items:rows.slice(start,end),nextCursor:end<rows.length?revision+'.'+end:null,total:rows.length}
  }
  return Object.freeze({revision,page})
}
