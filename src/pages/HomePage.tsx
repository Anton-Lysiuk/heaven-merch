import { useMemo, useState } from 'react'
import { ArrowDown, ArrowRight, ArrowUpRight, Instagram, Send, SlidersHorizontal } from 'lucide-react'
import { Link } from 'react-router-dom'
import { StoreHeader } from '../components/StoreHeader'
import { CollectionSeal, BrandMark } from '../components/Brand'
import { ProductCard, responsiveImage } from '../components/ProductCard'
import { Editable, Slot } from '../admin/Editing'
import { useCatalog } from '../lib/CatalogContext'
import { safeUrl } from '../lib/format'
import { localDemo } from '../services/catalog'

export function HomePage() {
  const {data,content}=useCatalog()
  const [category,setCategory]=useState('all')
  const [sort,setSort]=useState('default')
  const products=useMemo(()=>{
    const list=(data?.products||[]).filter(p=>p.is_published&&(category==='all'||p.category_id===category))
    if(sort==='price-asc') list.sort((a,b)=>a.price-b.price)
    else if(sort==='price-desc') list.sort((a,b)=>b.price-a.price)
    else if(sort==='name') list.sort((a,b)=>a.name.localeCompare(b.name,'uk'))
    else if(sort==='new') list.sort((a,b)=>Number(b.is_new)-Number(a.is_new)||b.created_at.localeCompare(a.created_at))
    else list.sort((a,b)=>a.sort_order-b.sort_order)
    return list
  },[data,category,sort])
  return <>
    <StoreHeader/>
    <main>
      <section className="hero" aria-labelledby="hero-title">
        <div className="hero-copy">
          <div className="hero-kicker"><span className="kicker-line"/><Slot id="hero_kicker"/></div>
          <h1 id="hero-title"><Slot id="hero_title"/></h1>
          <p className="hero-description"><Slot id="hero_description"/></p>
          <a href="#catalog" className="hero-cta"><Slot id="hero_cta"/><ArrowDown size={19}/></a>
        </div>
        <div className="hero-photo">
          <Editable block target={{type:'content',id:'hero_image'}}>
            <img {...responsiveImage(content('hero_image'))} sizes="(max-width: 760px) 100vw, 54vw" alt="Стильова фотосесія колекції HEAVEN" fetchPriority="high"/>
          </Editable>
          <CollectionSeal/>
          <div className="photo-caption"><span>HEAVEN®</span><span>CAMPAIGN / 001</span></div>
        </div>
      </section>
      <section id="catalog" className="catalog-section section-wrap">
        <div className="section-eyebrow"><span className="eyebrow-line"/><Slot id="catalog_kicker"/></div>
        <div className="catalog-heading"><h2><Slot id="catalog_title"/></h2><span className="result-count">{String(products.length).padStart(2,'0')}</span></div>
        <div className="catalog-toolbar">
          <div className="category-tabs" aria-label="Категорії товарів">
            <button className={category==='all'?'selected':''} onClick={()=>setCategory('all')} aria-pressed={category==='all'}>Усі товари</button>
            {data?.categories.map(c=><button key={c.id} className={category===c.id?'selected':''} onClick={()=>setCategory(c.id)} aria-pressed={category===c.id}>{c.name}</button>)}
          </div>
          <label className="sort-control"><SlidersHorizontal size={16}/><span className="sr-only">Сортування</span>
            <select value={sort} onChange={e=>setSort(e.target.value)}>
              <option value="default">За замовчуванням</option><option value="new">Новинки</option>
              <option value="price-asc">Ціна: від низької</option><option value="price-desc">Ціна: від високої</option><option value="name">За назвою</option>
            </select>
          </label>
        </div>
        {products.length?<div className="product-grid">{products.map((p,i)=><ProductCard key={p.id} product={p} index={i}/>)}</div>:<p className="empty-state">У цій категорії поки немає товарів.</p>}
      </section>
      <section id="about" className="about-section">
        <div className="about-photo"><Editable block target={{type:'content',id:'about_image'}}><img {...responsiveImage(content('about_image'))} alt="Фотографія брендової кампанії" loading="lazy" sizes="(max-width: 760px) 100vw, 45vw"/></Editable></div>
        <div className="about-copy">
          <div className="section-eyebrow"><span className="eyebrow-line"/><Slot id="about_kicker"/></div>
          <h2><Slot id="about_title"/></h2>
          <p><Slot id="about_body"/></p>
          <a href="#catalog" className="text-link">До колекції <ArrowRight size={18}/></a>
        </div>
      </section>
      <section className="promo-section section-wrap">
        <div className="promo-image"><Editable block target={{type:'content',id:'promo_image'}}><img {...responsiveImage(content('promo_image'))} alt="Фотографія колекції" loading="lazy" sizes="180px"/></Editable></div>
        <div className="promo-copy"><h2><Slot id="promo_title"/></h2><p><Slot id="promo_body"/></p></div>
        <div className="promo-socials">
          <a href={safeUrl(content('instagram_url'))} target="_blank" rel="noreferrer" aria-label="Instagram"><Instagram size={21}/><ArrowUpRight size={14}/></a>
          <a href={safeUrl(content('telegram_url'))} target="_blank" rel="noreferrer" aria-label="Telegram"><Send size={21}/><ArrowUpRight size={14}/></a>
        </div>
      </section>
    </main>
    <footer id="contacts" className="store-footer">
      <div className="footer-main"><div className="brand-lockup"><BrandMark className="brand-mark"/><span className="brand-name"><Slot id="brand_name"/></span></div>
        <div className="footer-contact"><span>Контакти</span><a href={'mailto:'+content('contact_email')}><Slot id="contact_email"/></a></div>
      </div>
      <div className="footer-bottom"><span><Slot id="footer_text"/></span><Link to="/admin">Адміністрування</Link>{localDemo&&<span>Локальний перегляд</span>}</div>
    </footer>
  </>
}
