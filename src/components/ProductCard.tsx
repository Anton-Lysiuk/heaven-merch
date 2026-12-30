import { Link } from 'react-router-dom'
import { ArrowUpRight } from 'lucide-react'
import { Editable, productTarget } from '../admin/Editing'
import { formatPrice } from '../lib/format'
import { imageUrl } from '../lib/supabase'
import { useCatalog } from '../lib/CatalogContext'
import type { Product } from '../types/catalog'
export function responsiveImage(path:string) {
  if (/^\/images\/[^/]+\.jpg$/.test(path) && !path.includes('-640.jpg')) {
    return {src:imageUrl(path),srcSet:`${imageUrl(path.replace('.jpg','-640.jpg'))} 640w, ${imageUrl(path)} 1000w`}
  }
  return {src:imageUrl(path)}
}
export function ProductCard({product:p,index}:{product:Product;index:number}) {
  const {data}=useCatalog()
  const image=p.product_images[0]
  const category=data?.categories.find(c=>c.id===p.category_id)?.name
  return <article className="product-card">
    <Link to={'/product/'+p.slug} className="product-card-link">
      <div className="product-image">
        <Editable block target={productTarget(p,'image')}>
          {image?<img {...responsiveImage(image.path)} sizes="(max-width: 600px) 48vw, (max-width: 900px) 33vw, 25vw" alt={image.alt||p.name} loading={index<4?'eager':'lazy'}/>:<div className="image-placeholder">HEAVEN</div>}
        </Editable>
        <div className="card-badges">
          {p.is_new&&<span className="badge badge-new">NEW</span>}
          {p.original_price!==null&&p.original_price>p.price&&<span className="badge badge-sale">SALE</span>}
          {!p.available&&<span className="badge badge-muted">Немає в наявності</span>}
        </div>
        <span className="card-arrow" aria-hidden="true"><ArrowUpRight size={19}/></span>
      </div>
      <div className="card-meta"><span>{category}</span><span>№ {String(index+1).padStart(2,'0')}</span></div>
      <div className="card-title-row">
        <h3><Editable target={productTarget(p,'name')}>{p.name}</Editable></h3>
        <div className="card-price"><Editable target={productTarget(p,'price')}>{formatPrice(p.price)}</Editable>
          {p.original_price!==null&&p.original_price>p.price&&<del>{formatPrice(p.original_price)}</del>}
        </div>
      </div>
      <p className="card-description"><Editable target={productTarget(p,'description')}>{p.description}</Editable></p>
    </Link>
  </article>
}
