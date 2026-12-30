import { useEffect, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { Instagram, Menu, X, ArrowUpRight } from 'lucide-react'
import { BrandMark } from './Brand'
import { Slot } from '../admin/Editing'
import { useCatalog } from '../lib/CatalogContext'
import { safeUrl } from '../lib/format'
export function StoreHeader() {
  const [menu,setMenu]=useState(false)
  const location=useLocation()
  const {content}=useCatalog()
  useEffect(()=>{setMenu(false)},[location.pathname,location.hash])
  const links=[['Каталог','/#catalog'],['Про бренд','/#about'],['Контакти','/#contacts']]
  return <header className="store-header">
    <div className="header-inner">
      <Link to="/" className="brand-lockup" aria-label="HEAVEN MERCH, головна"><BrandMark className="brand-mark"/><span className="brand-name"><Slot id="brand_name"/></span></Link>
      <nav className={'main-nav '+(menu?'is-open':'')} aria-label="Основна навігація">
        {links.map(([label,to])=><Link key={to} to={to} className={location.hash===to.slice(1)||(!location.hash&&to==='/#catalog'&&location.pathname==='/')?'active':''} onClick={()=>setMenu(false)}>{label}</Link>)}
        <a className="mobile-social" href={safeUrl(content('instagram_url'))} target="_blank" rel="noreferrer">Instagram <ArrowUpRight size={15}/></a>
      </nav>
      <a className="social-link" href={safeUrl(content('instagram_url'))} target="_blank" rel="noreferrer"><Instagram size={17}/><span>Instagram</span><ArrowUpRight size={14}/></a>
      <button className="menu-toggle" aria-label={menu?'Закрити меню':'Відкрити меню'} aria-expanded={menu} onClick={()=>setMenu(!menu)}>{menu?<X/>:<Menu/>}</button>
    </div>
  </header>
}
