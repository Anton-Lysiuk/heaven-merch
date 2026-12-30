import { useState } from 'react'
import { ImagePlus, Plus, Trash2, X } from 'lucide-react'
import { Modal } from '../components/Modal'
import { useToast } from '../components/Toast'
import { useCatalog } from '../lib/CatalogContext'
import { imageUrl } from '../lib/supabase'
import { errorMessage, slugify } from '../lib/format'
import { saveProduct, type ProductInput } from '../services/catalog'
import { removeIfUnused, uploadImage, verifyImage } from '../services/images'
import type { Product, ProductImage, ProductVariant } from '../types/catalog'

export function ProductEditor({product,duplicate=false,close}:{product?:Product;duplicate?:boolean;close:()=>void}) {
  const {data,refresh}=useCatalog()
  const notify=useToast()
  const [id]=useState(()=>product&&!duplicate?product.id:crypto.randomUUID())
  const [name,setName]=useState(product?product.name+(duplicate?' — копія':''):'')
  const [slug,setSlug]=useState(product?product.slug+(duplicate?'-copy-'+id.slice(0,6):''):'')
  const [slugTouched,setSlugTouched]=useState(Boolean(product))
  const [description,setDescription]=useState(product?.description||'')
  const [details,setDetails]=useState(product?.details||'')
  const [price,setPrice]=useState(product?String(product.price):'')
  const [original,setOriginal]=useState(product?.original_price?String(product.original_price):'')
  const [category,setCategory]=useState(product?.category_id||data?.categories[0]?.id||'')
  const [available,setAvailable]=useState(product?.available??true)
  const [published,setPublished]=useState(duplicate?false:product?.is_published??false)
  const [featured,setFeatured]=useState(product?.is_featured??false)
  const [isNew,setIsNew]=useState(product?.is_new??true)
  const [order,setOrder]=useState(String(product?.sort_order??data?.products.length??0))
  const [images,setImages]=useState<ProductImage[]>((product?.product_images||[]).map(i=>({...i,id:duplicate?crypto.randomUUID():i.id,product_id:id})))
  const [variants,setVariants]=useState<ProductVariant[]>((product?.product_variants||[]).map(v=>({...v,id:duplicate?crypto.randomUUID():v.id,product_id:id})))
  const [uploaded,setUploaded]=useState<string[]>([])
  const [progress,setProgress]=useState<number|null>(null)
  const [busy,setBusy]=useState(false)
  const [error,setError]=useState('')
  const upload=async(file?:File)=>{
    if(!file)return
    setError('');setProgress(0)
    let path=''
    try {
      path=await uploadImage(file,'products',setProgress)
      await verifyImage(path)
      setUploaded(x=>[...x,path])
      setImages(x=>[...x,{id:crypto.randomUUID(),product_id:id,path,alt:name,sort_order:x.length}])
    } catch(e) {
      if(path) {try{await removeIfUnused(path)}catch{/* retain */}}
      setError(errorMessage(e))
    } finally {setProgress(null)}
  }
  const cancel=async()=>{
    if(busy||progress!==null)return
    for(const path of uploaded) {try{await removeIfUnused(path)}catch{/* retain unused file */}}
    close()
  }
  const submit=async()=>{
    setError('')
    if(!name.trim()||!slug||!category||!Number.isFinite(Number(price))||Number(price)<=0||!Number.isInteger(Number(order))) {setError('Перевірте назву, URL, категорію, ціну та порядок.');return}
    if(original && (!Number.isFinite(Number(original))||Number(original)<Number(price))) {setError('Попередня ціна має бути не нижчою за поточну.');return}
    if(variants.some(v=>!v.size.trim()||!v.color.trim()||!/^#[0-9a-f]{6}$/i.test(v.color_hex))) {setError('Заповніть розмір, колір і код кольору для кожного варіанта.');return}
    if(new Set(variants.map(v=>v.size+'|'+v.color)).size!==variants.length) {setError('Розміри й кольори варіантів мають бути унікальними.');return}
    setBusy(true)
    try {
      const input:ProductInput={id,name:name.trim(),slug,description:description.trim(),details:details.trim(),price:Number(price),original_price:original?Number(original):null,category_id:category,available,is_published:published,is_featured:featured,is_new:isNew,sort_order:Number(order),
        product_images:images.map((i,n)=>({...i,product_id:id,sort_order:n,alt:i.alt||name})),product_variants:variants.map(v=>({...v,product_id:id}))}
      await saveProduct(input)
      await refresh()
      const obsolete=[...(duplicate?[]:product?.product_images.map(i=>i.path)||[]),...uploaded].filter(p=>!images.some(i=>i.path===p))
      for (const path of obsolete) {try{await verifyAll(images.map(i=>i.path));await removeIfUnused(path)}catch(e){notify(errorMessage(e),'error')}}
      notify('Товар збережено.');close()
    } catch(e) {setError(errorMessage(e))} finally {setBusy(false)}
  }
  const updateVariant=(index:number,patch:Partial<ProductVariant>)=>setVariants(v=>v.map((x,i)=>i===index?{...x,...patch}:x))
  return <Modal wide title={duplicate?'Дублювати товар':product?'Редагувати товар':'Новий товар'} onClose={()=>{void cancel()}}>
    <form className="form-stack" onSubmit={e=>{e.preventDefault();void submit()}}>
      <div className="form-grid"><label>Назва<input required maxLength={160} value={name} onChange={e=>{setName(e.target.value);if(!slugTouched)setSlug(slugify(e.target.value))}}/></label>
        <label>URL товару<input required pattern="[a-z0-9]+(-[a-z0-9]+)*" value={slug} onChange={e=>{setSlugTouched(true);setSlug(e.target.value)}}/></label></div>
      <label>Опис<textarea rows={3} value={description} onChange={e=>setDescription(e.target.value)}/></label>
      <label>Додаткова інформація<textarea rows={2} value={details} onChange={e=>setDetails(e.target.value)}/></label>
      <div className="form-grid"><label>Категорія<select required value={category} onChange={e=>setCategory(e.target.value)}><option value="" disabled>Оберіть категорію</option>{data?.categories.map(c=><option key={c.id} value={c.id}>{c.name}</option>)}</select></label>
        <label>Порядок<input type="number" step="1" required value={order} onChange={e=>setOrder(e.target.value)}/></label>
        <label>Ціна, ₴<input type="number" min="0.01" step="0.01" required value={price} onChange={e=>setPrice(e.target.value)}/></label>
        <label>Попередня ціна, ₴<input type="number" min="0.01" step="0.01" value={original} onChange={e=>setOriginal(e.target.value)}/></label></div>
      <div className="check-row">{[[available,setAvailable,'У наявності'],[published,setPublished,'Опубліковано'],[featured,setFeatured,'Рекомендований'],[isNew,setIsNew,'Новинка']].map(([v,set,label])=><label key={String(label)}><input type="checkbox" checked={v as boolean} onChange={e=>(set as (v:boolean)=>void)(e.target.checked)}/>{String(label)}</label>)}</div>
      <div className="form-section-title">Фотографії</div>
      <div className="image-editor-grid">{images.map((i,n)=><div className="image-tile" key={i.id}><img src={imageUrl(i.path)} alt={i.alt||name}/><button type="button" aria-label="Прибрати фото" onClick={()=>setImages(x=>x.filter((_,j)=>j!==n))}><X size={15}/></button>
        <button type="button" className="image-first" onClick={()=>setImages(x=>[x[n],...x.filter((_,j)=>j!==n)])} disabled={n===0}>{n===0?'Головне':'Зробити головним'}</button></div>)}
        <label className="upload-tile"><ImagePlus size={23}/> Додати фото<input type="file" accept="image/jpeg,image/png,image/webp,image/avif" disabled={progress!==null||busy} onChange={e=>{void upload(e.target.files?.[0]);e.target.value=''}}/></label></div>
      {progress!==null&&<progress max={100} value={progress}/>}
      <div className="form-section-title">Варіанти</div>
      {variants.map((v,n)=><div className="variant-editor" key={v.id}>
        <label>Розмір<input value={v.size} onChange={e=>updateVariant(n,{size:e.target.value})}/></label>
        <label>Колір<input value={v.color} onChange={e=>updateVariant(n,{color:e.target.value})}/></label>
        <label>Зразок<input type="color" value={v.color_hex} onChange={e=>updateVariant(n,{color_hex:e.target.value})}/></label>
        <label className="variant-check"><input type="checkbox" checked={v.available} onChange={e=>updateVariant(n,{available:e.target.checked})}/>Є</label>
        <button type="button" className="icon-button" aria-label="Видалити варіант" onClick={()=>setVariants(x=>x.filter((_,j)=>j!==n))}><Trash2 size={17}/></button>
      </div>)}
      <button type="button" className="button secondary align-start" onClick={()=>setVariants(v=>[...v,{id:crypto.randomUUID(),product_id:id,size:'',color:'',color_hex:'#888888',available:true}])}><Plus size={17}/> Додати варіант</button>
      {error&&<p className="form-error" role="alert">{error}</p>}
      <div className="modal-actions"><button type="button" className="button secondary" onClick={()=>{void cancel()}} disabled={busy||progress!==null}>Скасувати</button><button className="button primary" disabled={busy||progress!==null}>{busy?'Збереження…':'Зберегти товар'}</button></div>
    </form>
  </Modal>
}
async function verifyAll(paths:string[]) {for(const path of paths) await verifyImage(path)}
