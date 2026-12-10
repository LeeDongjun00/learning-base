export function BrandIcon({ size = 44, className = '' }: { size?: number; className?: string }) {
  return <img src={`${import.meta.env.BASE_URL}app-icon.svg`} width={size} height={size} alt="" className={className}/>;
}
