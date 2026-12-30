import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react'
import { getCatalog } from '../services/catalog'
import type { CatalogData, ContentId } from '../types/catalog'
import { errorMessage } from './format'
import { useAuth } from './AuthContext'
type CatalogContextValue = {
  data: CatalogData | null
  loading: boolean
  error: string | null
  refresh: ()=>Promise<void>
  content: (id: ContentId)=>string
}
const CatalogContext = createContext<CatalogContextValue | null>(null)
export function CatalogProvider({children}:{children:ReactNode}) {
  const {admin}=useAuth()
  const [data,setData] = useState<CatalogData|null>(null)
  const [loading,setLoading] = useState(true)
  const [error,setError] = useState<string|null>(null)
  const refresh = useCallback(async()=>{
    try { setError(null); setData(await getCatalog()) }
    catch(e) { setError(errorMessage(e)) }
    finally { setLoading(false) }
  },[])
  useEffect(()=>{void refresh()},[refresh,admin])
  const content = (id: ContentId)=>data?.content.find(c=>c.id===id)?.value || ''
  return <CatalogContext.Provider value={{data,loading,error,refresh,content}}>{children}</CatalogContext.Provider>
}
export function useCatalog() {
  const ctx = useContext(CatalogContext)
  if (!ctx) throw new Error('CatalogProvider is required')
  return ctx
}
