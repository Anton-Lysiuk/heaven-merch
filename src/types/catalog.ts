export interface Category {
  id: string
  name: string
  slug: string
  sort_order: number
}
export interface ProductImage {
  id: string
  product_id: string
  path: string
  alt: string
  sort_order: number
}
export interface ProductVariant {
  id: string
  product_id: string
  size: string
  color: string
  color_hex: string
  available: boolean
}
export interface Product {
  id: string
  name: string
  slug: string
  description: string
  details: string
  price: number
  original_price: number | null
  category_id: string
  available: boolean
  is_published: boolean
  is_featured: boolean
  is_new: boolean
  sort_order: number
  created_at: string
  updated_at: string
  product_images: ProductImage[]
  product_variants: ProductVariant[]
}
export interface ContentSlot {
  id: string
  value: string
  kind: 'text' | 'image' | 'url'
  is_published: boolean
}
export interface CatalogData {
  categories: Category[]
  products: Product[]
  content: ContentSlot[]
}
export const CONTENT_IDS = [
  'brand_name','hero_kicker','hero_title','hero_description','hero_cta','hero_image',
  'catalog_kicker','catalog_title','about_kicker','about_title','about_body','about_image',
  'promo_title','promo_body','promo_image','footer_text','contact_email','instagram_url','telegram_url'
] as const
export type ContentId = typeof CONTENT_IDS[number]
