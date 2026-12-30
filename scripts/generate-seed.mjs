import { writeFileSync } from 'node:fs'
const uid = (group, n) => `${group}0000000-0000-4000-8000-${String(n).padStart(12,'0')}`
const categories = [
  ['Футболки','tees'],['Худі','hoodies'],['Аксесуари','accessories']
].map(([name,slug],i)=>({id:uid(1,i+1),name,slug,sort_order:i}))
const rows = [
  ['Graphic Tee 01','graphic-tee-01','Футболка вільного крою з виразним графічним принтом.',790,null,0,'tee-2.jpg','Чорний','#181818',true,true],
  ['Everyday Hoodie','everyday-hoodie','М’яке худі оверсайз із капюшоном на щодень.',1690,1990,1,'hoodie.jpg','Сірий','#929292',true,false],
  ['Studio Sweatshirt','studio-sweatshirt','Світшот вільного силуету з м’якою фактурою.',1390,null,1,'hoodie-2.jpg','Чорний','#171717',false,true],
  ['Classic Cap','classic-cap','Легка кепка з регульованою застібкою.',590,null,2,'cap.jpg','Білий','#eeeeea',false,false],
  ['Canvas Tote','canvas-tote','Містка сумка зі щільної тканини.',490,null,2,'bag.jpg','Пісочний','#b19a75',false,true],
  ['Essential Tee','essential-tee','Базова бавовняна футболка прямого крою.',690,null,0,'tee.jpg','Білий','#eeeeea',false,false]
]
const products = rows.map(([name,slug,description,price,original_price,cat,file,color,hex,featured,is_new],i)=>{
  const id=uid(2,i+1)
  return {id,name,slug,description,details:'Догляд — делікатне прання за температури 30 °C.',price,original_price,category_id:categories[cat].id,available:true,is_published:true,is_featured:featured,is_new,sort_order:i,created_at:'2026-01-01T00:00:00Z',updated_at:'2026-01-01T00:00:00Z',
  product_images:[{id:uid(3,i+1),product_id:id,path:'/images/'+file,alt:name,sort_order:0}],
  product_variants:(cat===2?['One size']:['S','M','L','XL']).map((size,j)=>({id:uid(4,i*10+j+1),product_id:id,size,color,color_hex:hex,available:true}))}
})
const slots = {
  brand_name:['text','HEAVEN MERCH'],
  hero_kicker:['text','КОЛЕКЦІЯ 01 / 2026'],
  hero_title:['text','HEAVEN\nMERCH'],
  hero_description:['text','Одяг та аксесуари для тих, хто створює власні правила. Колекція HEAVEN у кожній деталі.'],
  hero_cta:['text','Переглянути каталог'],
  hero_image:['image','/images/campaign-editorial.jpg'],
  catalog_kicker:['text','01 / COLLECTION'],
  catalog_title:['text','Каталог'],
  about_kicker:['text','02 / ABOUT'],
  about_title:['text','Всесвіт HEAVEN'],
  about_body:['text','HEAVEN MERCH — колекція одягу й аксесуарів, натхненна простором HEAVEN, музикою та міською культурою. Речі для щоденного самовираження.'],
  about_image:['image','/images/studio.jpg'],
  promo_title:['text','Залишайся на зв’язку'],
  promo_body:['text','Стеж за новинами та новими колекціями HEAVEN.'],
  promo_image:['image','/images/hoodie-2.jpg'],
  footer_text:['text','© HEAVEN MERCH'],
  contact_email:['text','merch@heaven.ua'],
  instagram_url:['url','https://www.instagram.com/'],
  telegram_url:['url','https://t.me/']
}
const content=Object.entries(slots).map(([id,[kind,value]])=>({id,kind,value,is_published:true}))
writeFileSync('src/data/demo.json',JSON.stringify({categories,products,content},null,2)+'\n')
const q = x => x===null?'NULL':typeof x==='boolean'?String(x):typeof x==='number'?String(x):"'"+String(x).replaceAll("'","''")+"'"
const insert=(table,fields,records)=>`insert into public.${table} (${fields.join(', ')}) values\n`+records.map(r=>'('+fields.map(f=>q(r[f])).join(', ')+')').join(',\n')+'\non conflict (id) do nothing;\n'
let sql='-- Sample content. Replace sample photography, prices and social links before launch.\n'
sql+=insert('categories',['id','name','slug','sort_order'],categories)
sql+=insert('products',['id','name','slug','description','details','price','original_price','category_id','available','is_published','is_featured','is_new','sort_order'],products)
sql+=insert('product_images',['id','product_id','path','alt','sort_order'],products.flatMap(p=>p.product_images))
sql+=insert('product_variants',['id','product_id','size','color','color_hex','available'],products.flatMap(p=>p.product_variants))
sql+=insert('website_content',['id','kind','value','is_published'],content)
writeFileSync('supabase/seed.sql',sql)
