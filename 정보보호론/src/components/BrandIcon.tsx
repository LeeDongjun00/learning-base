export function BrandIcon({size=24,className=''}:{size?:number;className?:string}){
  return <img src="/app-icon-green.png" alt="" aria-hidden="true" width={size} height={size} className={`shrink-0 object-cover ${className}`}/>
}
