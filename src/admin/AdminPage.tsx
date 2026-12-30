import { useState, type ReactNode } from 'react'
import { Link, Navigate, Outlet, useNavigate } from 'react-router-dom'
import { ArrowUpRight, Copy, Eye, LogOut, Pencil, Plus, Trash2, Package, Layers, FileText } from 'lucide-react'
import { BrandMark } from '../components/Brand'
import { Modal } from '../components/Modal'
import { useToast } from '../components/Toast'
import { useAuth } from '../lib/AuthContext'
import { useCatalog } from '../lib/CatalogContext'
import { errorMessage, formatPrice, slugify } from '../lib/format'
import { imageUrl } from '../lib/supabase'
import { deleteCategory, deleteProduct, localDemo, resetDemo, saveCategory, saveProduct } from '../services/catalog'
import { removeIfUnused } from '../services/images'
import type { Category, Product } from '../types/catalog'
import { EditModal } from './Editing'
import { ProductEditor } from './ProductEditor'

export function AdminGuard() {
  const {admin,loading}=useAuth()
  if(loading) return <div className="loading-screen">Перевірка доступу…</div>
  return admin?<Outlet/>:<Navigate to="/admin/login" replace/>
}
export function AdminHeader() {
  const {logout}=useAuth()
  const notify=useToast()
  const navigate=useNavigate()
  return <header className="admin-header"><Link to="/admin" className="brand-lockup"><BrandMark className="brand-mark"/><span className="brand-name">HEAVEN MERCH</span></Link>
    <div className="admin-header-actions"><Link className="button dark-secondary" to="/">На сайт <ArrowUpRight size={16}/></Link>
      {!localDemo&&<button className="button dark-secondary" onClick={()=>{void logout().then(()=>navigate('/admin/login')).catch(e=>notify(errorMessage(e),'error'))}}><LogOut size={16}/> Вийти</button>}
    </div>
  </header>
}
export function LoginPage() {
  const {login,admin,loading}=useAuth()
  const navigate=useNavigate()
  const [email,setEmail]=useState('')
  const [password,setPassword]=useState('')
  const [busy,setBusy]=useState(false)
  const [error,setError]=useState('')
  if(loading) return <div className="loading-screen">Перевірка доступу…</div>
  if(admin) return <Navigate to="/admin" replace/>
  return <><AdminHeader/><main className="login-shell"><form className="login-card form-stack" onSubmit={e=>{
    e.preventDefault();setBusy(true);setError('')
    void login(email,password).then(()=>navigate('/admin',{replace:true})).catch(err=>setError(errorMessage(err))).finally(()=>setBusy(false))
  }}><div className="section-eyebrow"><span className="eyebrow-line"/> HEAVEN MERCH / CMS</div><h1 className="admin-title">Вхід до CMS</h1>
    <p>Увійдіть за допомогою облікового запису адміністратора.</p>
    <label>Email<input type="email" required autoComplete="username" value={email} onChange={e=>setEmail(e.target.value)}/></label>
    <label>Пароль<input type="password" required autoComplete="current-password" value={password} onChange={e=>setPassword(e.target.value)}/></label>
    {error&&<p className="form-error" role="alert">{error}</p>}
    <button className="button primary" disabled={busy}>{busy?'Вхід…':'Увійти'}</button>
  </form></main></>
}
const slotNames:Record<string,string>={
  brand_name:'Назва бренду',hero_kicker:'Підпис колекції',hero_title:'Заголовок першого екрана',hero_description:'Опис першого екрана',hero_cta:'Кнопка каталогу',hero_image:'Головне фото',
  catalog_kicker:'Підпис каталогу',catalog_title:'Заголовок каталогу',about_kicker:'Підпис про бренд',about_title:'Заголовок про бренд',about_body:'Текст про бренд',about_image:'Фото про бренд',
  promo_title:'Промозаголовок',promo_body:'Промотекст',promo_image:'Промофото',footer_text:'Текст футера',contact_email:'Контактний email',instagram_url:'Instagram URL',telegram_url:'Telegram URL'
}
export function AdminPage() {
  const {data,refresh}=useCatalog()
  const notify=useToast()
  const [tab,setTab]=useState<'products'|'categories'|'content'>('products')
  const [editor,setEditor]=useState<{product?:Product;duplicate?:boolean}|null>(null)
  const [category,setCategory]=useState<Category|null>(null)
  const [slot,setSlot]=useState<string|null>(null)
  const [confirm,setConfirm]=useState<{title:string;action:()=>Promise<void>}|null>(null)
  const [busy,setBusy]=useState(false)
  const [query,setQuery]=useState('')
  const remove=(p:Product)=>setConfirm({title:'Видалити товар «'+p.name+'»?',action:async()=>{
    await deleteProduct(p.id);await refresh()
    for(const i of p.product_images){try{await removeIfUnused(i.path)}catch(e){notify(errorMessage(e),'error')}}
    notify('Товар видалено.')
  }})
  const toggle=async(p:Product)=>{
    setBusy(true)
    try {await saveProduct({...p,is_published:!p.is_published});await refresh();notify(p.is_published?'Товар приховано.':'Товар опубліковано.')}
    catch(e){notify(errorMessage(e),'error')} finally{setBusy(false)}
  }
  const runConfirm=async()=>{
    if(!confirm)return
    setBusy(true)
    try{await confirm.action();setConfirm(null)}catch(e){notify(errorMessage(e),'error')}finally{setBusy(false)}
  }
  const filtered=(data?.products||[]).filter(p=>(p.name+' '+p.slug).toLowerCase().includes(query.toLowerCase()))
  return <><AdminHeader/><main className="admin-layout section-wrap">
    <div className="admin-intro"><div><div className="section-eyebrow"><span className="eyebrow-line"/> HEAVEN MERCH / CMS</div><h1 className="admin-title">Керування сайтом</h1></div>
      <Link className="button primary" to="/admin/preview"><Eye size={18}/> Візуальне редагування</Link></div>
    {localDemo&&<div className="demo-notice">Локальний перегляд. Зміни зберігаються лише в цьому браузері. <button onClick={()=>setConfirm({title:'Скинути локальні зміни?',action:async()=>{resetDemo();await refresh();notify('Початкові дані відновлено.')}})}>Скинути</button></div>}
    <nav className="admin-tabs" aria-label="Розділи CMS">
      {([['products','Товари',Package],['categories','Категорії',Layers],['content','Вміст сайту',FileText]] as const).map(([key,label,Icon])=><button key={key} className={tab===key?'selected':''} onClick={()=>setTab(key)}><Icon size={17}/>{label}</button>)}
    </nav>
    {tab==='products'&&<section><div className="admin-section-head"><h2>Товари <span>({filtered.length})</span></h2><button className="button primary" onClick={()=>setEditor({})}><Plus size={18}/> Новий товар</button></div>
      <input className="admin-search" placeholder="Пошук товарів" aria-label="Пошук товарів" value={query} onChange={e=>setQuery(e.target.value)}/>
      <div className="admin-list">{filtered.map(p=><div className="admin-product-row" key={p.id}>
        {p.product_images[0]?<img src={imageUrl(p.product_images[0].path)} alt=""/>:<div className="admin-thumb-empty"/>}
        <div className="admin-product-name"><strong>{p.name}</strong><small>{data?.categories.find(c=>c.id===p.category_id)?.name} · {formatPrice(p.price)}</small></div>
        <button className={'status-pill '+(p.is_published?'published':'')} disabled={busy} onClick={()=>{void toggle(p)}} title="Змінити публікацію">{p.is_published?'Опубліковано':'Чернетка'}</button>
        <div className="row-actions"><button className="icon-button" aria-label={'Редагувати '+p.name} onClick={()=>setEditor({product:p})}><Pencil size={17}/></button>
          <button className="icon-button" aria-label={'Дублювати '+p.name} onClick={()=>setEditor({product:p,duplicate:true})}><Copy size={17}/></button>
          <button className="icon-button danger" aria-label={'Видалити '+p.name} onClick={()=>remove(p)}><Trash2 size={17}/></button></div>
      </div>)}</div>{!filtered.length&&<p className="empty-state">Товарів не знайдено.</p>}
    </section>}
    {tab==='categories'&&<section><div className="admin-section-head"><h2>Категорії</h2><button className="button primary" onClick={()=>setCategory({id:crypto.randomUUID(),name:'',slug:'',sort_order:data?.categories.length||0})}><Plus size={18}/> Нова категорія</button></div>
      <div className="admin-list">{data?.categories.map(c=><div className="admin-category-row" key={c.id}><div><strong>{c.name}</strong><small>{c.slug} · {c.sort_order}</small></div>
        <div className="row-actions"><button className="icon-button" aria-label={'Редагувати '+c.name} onClick={()=>setCategory(c)}><Pencil size={17}/></button>
          <button className="icon-button danger" aria-label={'Видалити '+c.name} onClick={()=>setConfirm({title:'Видалити категорію «'+c.name+'»?',action:async()=>{await deleteCategory(c.id);await refresh();notify('Категорію видалено.')}})}><Trash2 size={17}/></button></div></div>)}</div>
    </section>}
    {tab==='content'&&<section><div className="admin-section-head"><h2>Вміст сайту</h2></div>
      <div className="admin-list">{data?.content.map(c=><div className="admin-category-row" key={c.id}><div><strong>{slotNames[c.id]||c.id}</strong><small>{c.kind==='image'?'Зображення':c.value}</small></div><button className="icon-button" aria-label={'Редагувати '+(slotNames[c.id]||c.id)} onClick={()=>setSlot(c.id)}><Pencil size={17}/></button></div>)}</div>
    </section>}
  </main>
  {editor&&<ProductEditor product={editor.product} duplicate={editor.duplicate} close={()=>setEditor(null)}/>}
  {category&&<CategoryEditor category={category} close={()=>setCategory(null)}/>}
  {slot&&<EditModal target={{type:'content',id:slot as import('../types/catalog').ContentId}} close={()=>setSlot(null)}/>}
  {confirm&&<Modal title="Підтвердження" onClose={()=>{if(!busy)setConfirm(null)}}><p className="confirm-copy">{confirm.title}</p><div className="modal-actions">
    <button className="button secondary" disabled={busy} onClick={()=>setConfirm(null)}>Скасувати</button><button className="button destructive" disabled={busy} onClick={()=>{void runConfirm()}}>{busy?'Обробка…':'Підтвердити'}</button></div></Modal>}
  </>
}
function CategoryEditor({category,close}:{category:Category;close:()=>void}) {
  const {refresh}=useCatalog()
  const notify=useToast()
  const [name,setName]=useState(category.name)
  const [slug,setSlug]=useState(category.slug)
  const [touched,setTouched]=useState(Boolean(category.slug))
  const [order,setOrder]=useState(String(category.sort_order))
  const [error,setError]=useState('')
  const [busy,setBusy]=useState(false)
  const submit=async()=>{
    setBusy(true);setError('')
    try {await saveCategory({...category,name:name.trim(),slug,sort_order:Number(order)});await refresh();notify('Категорію збережено.');close()}
    catch(e){setError(errorMessage(e))}finally{setBusy(false)}
  }
  return <Modal title="Категорія" onClose={()=>{if(!busy)close()}}><form className="form-stack" onSubmit={e=>{e.preventDefault();void submit()}}>
    <label>Назва<input required value={name} onChange={e=>{setName(e.target.value);if(!touched)setSlug(slugify(e.target.value))}}/></label>
    <label>URL<input required pattern="[a-z0-9]+(-[a-z0-9]+)*" value={slug} onChange={e=>{setTouched(true);setSlug(e.target.value)}}/></label>
    <label>Порядок<input type="number" step="1" required value={order} onChange={e=>setOrder(e.target.value)}/></label>
    {error&&<p className="form-error">{error}</p>}<div className="modal-actions"><button type="button" className="button secondary" onClick={close}>Скасувати</button><button className="button primary" disabled={busy}>Зберегти</button></div>
  </form></Modal>
}
export function PreviewToolbar({children}:{children:ReactNode}) {
  return <><div className="preview-toolbar"><span><Pencil size={16}/> Режим редагування · Натисніть на текст, ціну або фото</span><Link to="/admin" className="button secondary">До CMS</Link></div>{children}</>
}
