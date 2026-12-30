import { createContext, useCallback, useContext, useState, type ReactNode } from 'react'
import { CheckCircle2, AlertCircle, X } from 'lucide-react'
type Notice = {id:number; message:string; type:'success'|'error'}
const ToastContext = createContext<(message:string,type?:Notice['type'])=>void>(()=>{})
export function ToastProvider({children}:{children:ReactNode}) {
  const [notices,setNotices] = useState<Notice[]>([])
  const notify = useCallback((message:string,type:Notice['type']='success')=>{
    const id = Date.now()+Math.random()
    setNotices(n=>[...n,{id,message,type}])
    setTimeout(()=>setNotices(n=>n.filter(x=>x.id!==id)),5000)
  },[])
  return <ToastContext.Provider value={notify}>{children}<div className="toast-stack" aria-live="polite">
    {notices.map(n=><div className={'toast '+n.type} key={n.id}>{n.type==='success'?<CheckCircle2 size={18}/>:<AlertCircle size={18}/>}<span>{n.message}</span><button aria-label="Закрити" onClick={()=>setNotices(x=>x.filter(i=>i.id!==n.id))}><X size={16}/></button></div>)}
  </div></ToastContext.Provider>
}
export const useToast = ()=>useContext(ToastContext)
