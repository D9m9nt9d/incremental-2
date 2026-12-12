import { type CurrencyName, Currencies } from "../scripts/currencies.ts"

function Currency({ id, text, size, className }:
  { id: CurrencyName, text?: string, size?: number, className?: string }
) {
  const currency = Currencies[id]

  const alt = text ? id + ': ' : id

  size = size ?? 5
  const imgSize = size * 4

  return (
    <div className={'flex flex-row items-center whitespace-pre-wrap inline-flex align-bottom w-max h-max ' + (className ?? '')}>
      {currency.Icon
        ? <img draggable='false' style={{ height: `${imgSize}px` }} src={currency.Icon} alt={alt} />
        : alt}
      {text 
      && <span className={currency.className} style={{ fontSize: `${imgSize - 4}px` }}>
        {text}
      </span>}
    </div>
  )
}

export default Currency