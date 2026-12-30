export function BrandMark({className=''}:{className?:string}) {
  return <svg className={className} viewBox="0 0 42 42" fill="none" aria-hidden="true">
    <path d="M3 5h10v12h13V5h10v32H26V25H13v12H3V5Z" fill="currentColor"/>
    <path d="m35 0 1.8 4.7L42 6.5l-5.2 1.8L35 13l-1.8-4.7L28 6.5l5.2-1.8L35 0Z" fill="currentColor" stroke="#171816" strokeWidth="1.2"/>
  </svg>
}
export function CollectionSeal() {
  return <svg className="collection-seal" viewBox="0 0 120 120" aria-hidden="true">
    <defs><path id="seal-circle" d="M60,60 m-43,0 a43,43 0 1,1 86,0 a43,43 0 1,1 -86,0"/></defs>
    <circle cx="60" cy="60" r="58" fill="currentColor"/>
    <text fill="#171816" fontSize="10.1" fontWeight="700" letterSpacing="1.5"><textPath href="#seal-circle">HEAVEN MERCH • COLLECTION 01 • </textPath></text>
    <path d="m60 33 5.6 20.4L86 60l-20.4 6.6L60 87l-5.6-20.4L34 60l20.4-6.6L60 33Z" fill="#171816"/>
  </svg>
}
