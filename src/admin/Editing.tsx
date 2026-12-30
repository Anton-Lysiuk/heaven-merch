import { createContext, useContext, useState, type ReactNode, type KeyboardEvent } from 'react'
import { Pencil, Upload } from 'lucide-react'
import { Modal } from '../components/Modal'
import { useToast } from '../components/Toast'
import { useCatalog } from '../lib/CatalogContext'
import { imageUrl } from '../lib/supabase'
import { errorMessage, safeUrl } from '../lib/format'
import { saveContent, saveProduct, type ProductInput } from '../services/catalog'
import { removeIfUnused, uploadImage, verifyImage } from '../services/images'
import type { ContentId, Product } from '../types/catalog'

export type Target = {type:'content'; id:ContentId} | {type:'product'; id:string; field:'name'|'description'|'price'|'image'}
type EditState = {enabled:boolean;open:(t:Target)=>void}
const EditContext = createContext<EditState>({enabled:false,open:()=>{}})
export function EditingProvider({enabled,children}:{enabled:boolean;children:ReactNode}) {
  const [target,setTarget]=useState<Target|null>(null)
  return <EditContext.Provider value={{enabled,open:setTarget}}>{children}
    {target && enabled && <EditModal target={target} close={()=>setTarget(null)}/>}
  </EditContext.Provider>
}
export function Editable({target,children,block=false}:{target:Target;children:ReactNode;block?:boolean}) {
  const {enabled,open}=useContext(EditContext)
  if (!enabled) return <>{children}</>
  const Tag=block?'div':'span'
  const key=(e:KeyboardEvent)=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();e.stopPropagation();open(target)}}
  return <Tag className={'editable '+(block?'editable-block':'')} role="button" tabIndex={0} aria-label="Редагувати вміст"
    onClick={e=>{e.preventDefault();e.stopPropagation();open(target)}} onKeyDown={key}>{children}<span className="edit-indicator"><Pencil size={12}/></span></Tag>
}
export function Slot({id,block=false}:{id:ContentId;block?:boolean}) {
  const {content}=useCatalog()
  return <Editable target={{type:'content',id}} block={block}>{content(id)}</Editable>
}
export function EditModal({target,close}:{target:Target;close:()=>void}) {
  const {data,refresh}=useCatalog()
  const notify=useToast()
  const slot=target.type==='content'?data?.content.find(c=>c.id===target.id):undefined
  const product=target.type==='product'?data?.products.find(p=>p.id===target.id):undefined
  const kind=slot?.kind || (target.type==='product'&&target.field==='image'?'image':'text')
  const initial=slot?.value ?? (target.type==='product'&&product ? target.field==='image' ? product.product_images[0]?.path || '' : String(product[target.field as 'name'|'description'|'price']) : '')
  const [value,setValue]=useState(initial)
  const [file,setFile]=useState<File|null>(null)
  const [preview,setPreview]=useState('')
  const [busy,setBusy]=useState(false)
  const [progress,setProgress]=useState<number|null>(null)
  const [error,setError]=useState('')
  const onFile=(f:File|null)=>{
    setFile(f);setError('')
    setPreview(old=>{if(old) URL.revokeObjectURL(old);return f?URL.createObjectURL(f):''})
  }
  const save=async()=>{
    setBusy(true);setError('')
    let uploaded=''
    try {
      if (kind==='url' && value && !safeUrl(value)) throw new Error('Вкажіть повну адресу http або https.')
      let next=value
      if (kind==='image' && file) {
        setProgress(0)
        uploaded=await uploadImage(file,target.type==='product'?'products':'banners',setProgress)
        await verifyImage(uploaded)
        next=uploaded
      }
      if (target.type==='content') await saveContent(target.id,next)
      else if (product) {
        if (target.field==='price' && (!Number.isFinite(Number(next)) || Number(next)<=0 || (product.original_price!==null && Number(next)>product.original_price))) throw new Error('Перевірте ціну та попередню ціну.')
        const updated:ProductInput={...product}
        if (target.field==='price') updated.price=Number(next)
        else if (target.field==='name') updated.name=next
        else if (target.field==='description') updated.description=next
        else {
          const images=[...product.product_images]
          if (images.length) images[0]={...images[0],path:next}
          else images.push({id:crypto.randomUUID(),product_id:product.id,path:next,alt:product.name,sort_order:0})
          updated.product_images=images
        }
        await saveProduct(updated)
      } else throw new Error('Товар не знайдено.')
      await refresh()
      notify('Зміни збережено.')
      if (kind==='image' && initial!==next) {
        try {await verifyImage(next); await removeIfUnused(initial)} catch(e) {notify(errorMessage(e),'error')}
      }
      if(preview) URL.revokeObjectURL(preview)
      close()
    } catch(e) {
      if(uploaded) {try {await removeIfUnused(uploaded)} catch {/* retain file */}}
      setError(errorMessage(e))
    } finally {setBusy(false);setProgress(null)}
  }
  const title=kind==='image'?'Заміна зображення':target.type==='product'&&target.field==='price'?'Редагування ціни':'Редагування вмісту'
  const closeSafe=()=>{if(!busy){if(preview) URL.revokeObjectURL(preview);close()}}
  return <Modal title={title} onClose={closeSafe}>
    <form onSubmit={e=>{e.preventDefault();void save()}} className="form-stack">
      {kind==='image'?<>
        {(preview||value)&&<img className="editor-preview" src={preview||imageUrl(value)} alt="Попередній перегляд"/>}
        <label className="upload-label"><Upload size={18}/> Обрати зображення<input type="file" accept="image/jpeg,image/png,image/webp,image/avif" onChange={e=>onFile(e.target.files?.[0]||null)}/></label>
        <small>JPEG, PNG, WebP або AVIF, до 8 МБ.</small>
      </>:target.type==='product'&&target.field==='price'?
        <label>Ціна, ₴<input required type="number" min="0.01" step="0.01" value={value} onChange={e=>setValue(e.target.value)}/></label>:
        <label>Значення<textarea required={kind==='url'} rows={4} value={value} onChange={e=>setValue(e.target.value)}/></label>}
      {progress!==null&&<progress max={100} value={progress}/>}
      {error&&<p className="form-error" role="alert">{error}</p>}
      <div className="modal-actions"><button type="button" className="button secondary" onClick={closeSafe} disabled={busy}>Скасувати</button><button className="button primary" disabled={busy}>{busy?'Збереження…':'Зберегти'}</button></div>
    </form>
  </Modal>
}
export function productTarget(product:Product,field:'name'|'description'|'price'|'image'):Target {return {type:'product',id:product.id,field}}
