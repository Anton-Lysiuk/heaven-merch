import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ArrowLeft, Check } from 'lucide-react'
import { StoreHeader } from '../components/StoreHeader'
import { responsiveImage } from '../components/ProductCard'
import { useCatalog } from '../lib/CatalogContext'
import { formatPrice } from '../lib/format'
export function ProductPage() {
  const {slug}=useParams()
  const {data}=useCatalog()
  const product=data?.products.find(p=>p.slug===slug&&p.is_published)
  const [imageIndex,setImageIndex]=useState(0)
  const [size,setSize]=useState('')
  const [color,setColor]=useState('')
  useEffect(()=>{setImageIndex(0);setSize('');setColor('')},[slug])
  useEffect(()=>{
    if (!product) return
    document.title=product.name+' — HEAVEN MERCH'
    const meta=document.querySelector('meta[name="description"]')
    const previous=meta?.getAttribute('content')
    meta?.setAttribute('content',product.description)
    return ()=>{document.title='HEAVEN MERCH — Колекція'; if(previous) meta?.setAttribute('content',previous)}
  },[product])
  if (!product) return <><StoreHeader/><main className="section-wrap empty-state"><h1>Товар не знайдено</h1><Link className="text-link" to="/#catalog"><ArrowLeft size={17}/> До каталогу</Link></main></>
  const images=product.product_images
  const current=images[imageIndex]||images[0]
  const sizes=[...new Set(product.product_variants.map(v=>v.size))]
  const colors=[...new Map(product.product_variants.map(v=>[v.color,{name:v.color,hex:v.color_hex}])).values()]
  const available=product.available && (!size||!color||product.product_variants.some(v=>v.size===size&&v.color===color&&v.available))
  return <><StoreHeader/><main className="product-detail section-wrap">
    <Link className="back-link" to="/#catalog"><ArrowLeft size={17}/> До каталогу</Link>
    <div className="detail-grid"><div className="detail-gallery">
      <div className="detail-main-image">{current?<img {...responsiveImage(current.path)} sizes="(max-width: 760px) 100vw, 50vw" alt={current.alt||product.name}/>:<div className="image-placeholder">HEAVEN</div>}</div>
      {images.length>1&&<div className="detail-thumbs">{images.map((i,n)=><button key={i.id} className={n===imageIndex?'selected':''} onClick={()=>setImageIndex(n)} aria-label={'Фото '+(n+1)}><img {...responsiveImage(i.path)} alt=""/></button>)}</div>}
    </div><div className="product-info">
      <div className="section-eyebrow"><span className="eyebrow-line"/>{data?.categories.find(c=>c.id===product.category_id)?.name}</div>
      <h1>{product.name}</h1>
      <div className="detail-price">{formatPrice(product.price)} {product.original_price!==null&&product.original_price>product.price&&<del>{formatPrice(product.original_price)}</del>}</div>
      <p>{product.description}</p>
      {sizes.length>0&&<fieldset><legend>Розмір</legend><div className="variant-options">{sizes.map(s=><button key={s} className={size===s?'selected':''} onClick={()=>setSize(s)} aria-pressed={size===s}>{s}</button>)}</div></fieldset>}
      {colors.length>0&&<fieldset><legend>Колір{color?' · '+color:''}</legend><div className="variant-options">{colors.map(c=><button key={c.name} className={color===c.name?'selected':''} onClick={()=>setColor(c.name)} aria-label={c.name} aria-pressed={color===c.name}><span className="color-swatch" style={{background:c.hex}}/>{c.name}</button>)}</div></fieldset>}
      <p className="availability"><Check size={17}/>{available?'В наявності':'Немає в наявності'}</p>
      {product.details&&<div className="detail-extra"><h2>Деталі</h2><p>{product.details}</p></div>}
    </div></div>
  </main></>
}
