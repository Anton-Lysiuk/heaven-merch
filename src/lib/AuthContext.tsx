import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import type { Session } from '@supabase/supabase-js'
import { supabase } from './supabase'
import { localDemo } from '../services/catalog'
type AuthState = {session:Session|null; admin:boolean; loading:boolean; login:(email:string,password:string)=>Promise<void>; logout:()=>Promise<void>}
const AuthContext = createContext<AuthState|null>(null)
export function AuthProvider({children}:{children:ReactNode}) {
  const [session,setSession] = useState<Session|null>(null)
  const [admin,setAdmin] = useState(localDemo)
  const [loading,setLoading] = useState(!localDemo)
  useEffect(()=>{
    if (!supabase) {setLoading(false);return}
    let active = true
    let revision = 0
    const apply = async (s: Session|null)=>{
      const current = ++revision
      if (!active) return
      setSession(s); setLoading(true); setAdmin(false)
      if (s) {
        const {data,error} = await supabase!.rpc('is_admin')
        if (active && current === revision) setAdmin(!error && data === true)
      }
      if (active && current === revision) setLoading(false)
    }
    // Defer database work outside the auth callback to avoid auth lock contention.
    const {data:{subscription}} = supabase.auth.onAuthStateChange((_event,s)=>{setTimeout(()=>{void apply(s)},0)})
    void supabase.auth.getSession().then(({data})=>{if (revision===0) void apply(data.session)})
    return ()=>{active=false;subscription.unsubscribe()}
  },[])
  const login = async (email:string,password:string)=>{
    if (!supabase) throw new Error('Supabase не налаштовано.')
    const {error} = await supabase.auth.signInWithPassword({email,password})
    if (error) throw new Error(error.message)
    const {data,error:checkError} = await supabase.rpc('is_admin')
    if (checkError || !data) { await supabase.auth.signOut(); throw new Error('Цей обліковий запис не має доступу до CMS.') }
  }
  const logout = async ()=>{if(supabase) {const {error}=await supabase.auth.signOut();if(error) throw new Error(error.message)}}
  return <AuthContext.Provider value={{session,admin,loading,login,logout}}>{children}</AuthContext.Provider>
}
export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('AuthProvider is required')
  return ctx
}
