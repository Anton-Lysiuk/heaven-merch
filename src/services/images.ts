import { createClient } from '@supabase/supabase-js'
import { BUCKET, imageUrl, requireSupabase } from '../lib/supabase'
import { localDemo, readDemo } from './catalog'

const extensions: Record<string,string> = {'image/jpeg':'jpg','image/png':'png','image/webp':'webp','image/avif':'avif'}
export function validateImage(file: File) {
  if (!extensions[file.type]) throw new Error('Оберіть JPEG, PNG, WebP або AVIF.')
  if (file.size > 8 * 1024 * 1024 || !file.size) throw new Error('Розмір зображення має бути до 8 МБ.')
  if (localDemo && file.size > 1024 * 1024) throw new Error('У локальному перегляді ліміт становить 1 МБ.')
}
export async function uploadImage(file: File, folder: 'products'|'banners'|'gallery'|'brand', progress: (n:number)=>void): Promise<string> {
  validateImage(file)
  if (localDemo) {
    const data = await new Promise<string>((resolve,reject)=>{
      const r = new FileReader()
      r.onload = ()=>resolve(String(r.result)); r.onerror = ()=>reject(new Error('Не вдалося прочитати файл.'))
      r.onprogress = e=>{if(e.lengthComputable) progress(Math.round(e.loaded/e.total*100))}
      r.readAsDataURL(file)
    })
    progress(100); return data
  }
  const db = requireSupabase()
  const {data:{session}} = await db.auth.getSession()
  if (!session) throw new Error('Увійдіть до адміністративної панелі.')
  // Supabase Storage uses fetch. XHR supplies upload progress through its custom fetch adapter.
  const uploadFetch: typeof fetch = (input, init) => new Promise((resolve,reject)=>{
    const xhr = new XMLHttpRequest()
    xhr.open(init?.method || 'GET', typeof input === 'string' ? input : input instanceof URL ? input.href : input.url)
    new Headers(init?.headers).forEach((v,k)=>xhr.setRequestHeader(k,v))
    xhr.upload.onprogress = e=>{if(e.lengthComputable) progress(Math.round(e.loaded/e.total*100))}
    xhr.onload = ()=>resolve(new Response(xhr.status === 204 ? null : xhr.responseText, {status:xhr.status,statusText:xhr.statusText,headers:{'Content-Type':xhr.getResponseHeader('Content-Type') || 'application/json'}}))
    xhr.onerror = ()=>reject(new Error('Не вдалося завантажити файл.'))
    xhr.onabort = ()=>reject(new Error('Завантаження скасовано.'))
    init?.signal?.addEventListener('abort',()=>xhr.abort(),{once:true})
    xhr.send(init?.body as XMLHttpRequestBodyInit | null)
  })
  const uploadClient = createClient(import.meta.env.VITE_SUPABASE_URL, import.meta.env.VITE_SUPABASE_ANON_KEY, {
    accessToken: async()=>session.access_token, global:{fetch:uploadFetch}
  })
  const path = `${folder}/${crypto.randomUUID()}.${extensions[file.type]}`
  progress(0)
  const {error} = await uploadClient.storage.from(BUCKET).upload(path,file,{contentType:file.type,upsert:false})
  if (error) throw new Error(error.message)
  progress(100)
  return path
}
export async function verifyImage(path: string) {
  if (path.startsWith('/') || path.startsWith('data:')) return
  const response = await fetch(imageUrl(path),{method:'HEAD',cache:'no-store'})
  if (!response.ok) throw new Error('Нове зображення поки недоступне. Попередній файл збережено.')
}
export async function removeIfUnused(path: string) {
  if (!path || path.startsWith('/') || path.startsWith('data:')) return
  if (localDemo) {
    const d = readDemo()
    if (d.content.some(c=>c.value === path) || d.products.some(p=>p.product_images.some(i=>i.path===path))) return
    return
  }
  const db = requireSupabase()
  const [images, slots] = await Promise.all([
    db.from('product_images').select('id').eq('path',path).limit(1),
    db.from('website_content').select('id').eq('kind','image').eq('value',path).limit(1)
  ])
  if (images.error || slots.error || images.data?.length || slots.data?.length) return
  const {error} = await db.storage.from(BUCKET).remove([path])
  if (error) throw new Error('Посилання оновлено, але старий файл не вдалося видалити.')
}
