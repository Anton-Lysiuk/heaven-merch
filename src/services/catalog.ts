import demo from '../data/demo.json'
import { isConfigured, requireSupabase } from '../lib/supabase'
import type { CatalogData, Category, ContentSlot, Product, ProductImage, ProductVariant } from '../types/catalog'

const DEMO_KEY = 'heaven-merch-local-demo-v1'
export const localDemo = !isConfigured
export function readDemo(): CatalogData {
  try {
    const saved = localStorage.getItem(DEMO_KEY)
    if (saved) return JSON.parse(saved) as CatalogData
  } catch { /* use bundled sample */ }
  return structuredClone(demo) as CatalogData
}
export function writeDemo(data: CatalogData) { localStorage.setItem(DEMO_KEY, JSON.stringify(data)) }
export function resetDemo() { localStorage.removeItem(DEMO_KEY) }
export async function getCatalog(): Promise<CatalogData> {
  if (localDemo) return readDemo()
  const db = requireSupabase()
  const [cats, products, content] = await Promise.all([
    db.from('categories').select('*').order('sort_order'),
    db.from('products').select('*, product_images(*), product_variants(*)').order('sort_order'),
    db.from('website_content').select('*')
  ])
  for (const result of [cats, products, content]) if (result.error) throw new Error(result.error.message)
  return { categories: cats.data as Category[], products: (products.data as Product[]).map(p => ({
    ...p, price: Number(p.price), original_price: p.original_price === null ? null : Number(p.original_price),
    product_images: [...p.product_images].sort((a,b) => a.sort_order-b.sort_order)
  })), content: content.data as ContentSlot[] }
}
export async function saveContent(id: string, value: string) {
  if (localDemo) {
    const data = readDemo()
    const slot = data.content.find(c => c.id === id)
    if (!slot) throw new Error('Секцію не знайдено.')
    slot.value = value; writeDemo(data); return
  }
  const { error } = await requireSupabase().from('website_content').update({value}).eq('id',id).select('id').single()
  if (error) throw new Error(error.message)
}
export type ProductInput = Omit<Product, 'id' | 'created_at' | 'updated_at' | 'product_images' | 'product_variants'> & {
  id?: string
  product_images: ProductImage[]
  product_variants: ProductVariant[]
}
export async function saveProduct(input: ProductInput): Promise<string> {
  if (localDemo) {
    const data = readDemo()
    const id = input.id || crypto.randomUUID()
    const old = data.products.find(p => p.id === id)
    if (data.products.some(p => p.slug === input.slug && p.id !== id)) throw new Error('Такий URL товару вже існує.')
    const now = new Date().toISOString()
    const product = { ...input, id, created_at: old?.created_at || now, updated_at: now,
      product_images: input.product_images.map(i => ({...i, product_id:id})),
      product_variants: input.product_variants.map(v => ({...v, product_id:id})) }
    data.products = [...data.products.filter(p => p.id !== id), product]
    writeDemo(data); return id
  }
  const { id, product_images, product_variants, ...fields } = input
  const productId = id || crypto.randomUUID()
  const {error} = await requireSupabase().rpc('save_product', {
    p_product: {...fields, id:productId}, p_images:product_images, p_variants:product_variants
  })
  if (error) throw new Error(error.message)
  return productId
}
export async function deleteProduct(id: string) {
  if (localDemo) { const d = readDemo(); d.products = d.products.filter(p => p.id !== id); writeDemo(d); return }
  const {error} = await requireSupabase().from('products').delete().eq('id',id)
  if (error) throw new Error(error.message)
}
export async function saveCategory(category: Category) {
  if (localDemo) {
    const d = readDemo()
    if (d.categories.some(c => c.slug === category.slug && c.id !== category.id)) throw new Error('Такий URL категорії вже існує.')
    d.categories = [...d.categories.filter(c => c.id !== category.id), category]; writeDemo(d); return
  }
  const {error} = await requireSupabase().from('categories').upsert(category)
  if (error) throw new Error(error.message)
}
export async function deleteCategory(id: string) {
  if (localDemo) {
    const d = readDemo()
    if (d.products.some(p => p.category_id === id)) throw new Error('Спочатку перемістіть товари з цієї категорії.')
    d.categories = d.categories.filter(c => c.id !== id); writeDemo(d); return
  }
  const {error} = await requireSupabase().from('categories').delete().eq('id',id)
  if (error) throw new Error(error.message)
}
