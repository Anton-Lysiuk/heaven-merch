export const formatPrice = (price: number) => new Intl.NumberFormat('uk-UA', {
  style: 'currency', currency: 'UAH', minimumFractionDigits:0, maximumFractionDigits: 2
}).format(price)
const transliteration:Record<string,string> = {
  а:'a',б:'b',в:'v',г:'h',ґ:'g',д:'d',е:'e',є:'ie',ж:'zh',з:'z',и:'y',і:'i',ї:'i',й:'i',к:'k',л:'l',м:'m',н:'n',о:'o',п:'p',р:'r',с:'s',т:'t',у:'u',ф:'f',х:'kh',ц:'ts',ч:'ch',ш:'sh',щ:'shch',ь:'',ю:'iu',я:'ia',ы:'y',э:'e',ъ:''
}
export function slugify(value: string) {
  return [...value.toLowerCase()].map(c=>transliteration[c]??c).join('').normalize('NFKD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
}
export function errorMessage(error: unknown) {
  return error instanceof Error ? error.message : 'Сталася помилка. Спробуйте ще раз.'
}
export function safeUrl(value: string) {
  try { const url = new URL(value); return ['https:', 'http:'].includes(url.protocol) ? url.href : undefined } catch { return undefined }
}
