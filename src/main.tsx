import { useEffect } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter, Link, Route, Routes, useLocation } from 'react-router-dom'
import { CatalogProvider, useCatalog } from './lib/CatalogContext'
import { AuthProvider } from './lib/AuthContext'
import { ToastProvider } from './components/Toast'
import { HomePage } from './pages/HomePage'
import { ProductPage } from './pages/ProductPage'
import { AdminGuard, AdminPage, LoginPage, PreviewToolbar } from './admin/AdminPage'
import { EditingProvider } from './admin/Editing'
import './styles/store.css'
import './styles/admin.css'

function AppRoutes() {
  const location=useLocation()
  const {loading,error,data,refresh}=useCatalog()
  useEffect(()=>{
    if(loading)return
    if(location.hash) {
      const timer=setTimeout(()=>document.getElementById(decodeURIComponent(location.hash.slice(1)))?.scrollIntoView(),50)
      return ()=>clearTimeout(timer)
    }
    window.scrollTo(0,0)
  },[location.pathname,location.hash,loading])
  if(loading) return <div className="loading-screen">Завантаження HEAVEN MERCH…</div>
  if(error&&!data) return <div className="loading-screen"><div><h1>Не вдалося завантажити сайт</h1><p>{error}</p><button className="button primary" onClick={()=>{void refresh()}}>Спробувати ще раз</button></div></div>
  return <Routes>
    <Route path="/" element={<HomePage/>}/>
    <Route path="/product/:slug" element={<ProductPage/>}/>
    <Route path="/admin/login" element={<LoginPage/>}/>
    <Route element={<AdminGuard/>}>
      <Route path="/admin" element={<AdminPage/>}/>
      <Route path="/admin/preview" element={<EditingProvider enabled><PreviewToolbar><HomePage/></PreviewToolbar></EditingProvider>}/>
    </Route>
    <Route path="*" element={<div className="loading-screen"><div><h1>Сторінку не знайдено</h1><Link className="button primary" to="/">На головну</Link></div></div>}/>
  </Routes>
}
createRoot(document.getElementById('root')!).render(<BrowserRouter basename={import.meta.env.BASE_URL}><ToastProvider><AuthProvider><CatalogProvider><AppRoutes/></CatalogProvider></AuthProvider></ToastProvider></BrowserRouter>)
