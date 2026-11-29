import { type CurrencyName, Currencies } from "../scripts/currencies.ts"

function Currency({ id, text }:
  { id: CurrencyName, text?: string }
) {
  const currency = Currencies[id]

  const alt = text ? id + ':' : id

  return (
    <div className='flex flex-row items-center whitespace-pre-wrap w-fit h-fit'>
      {currency.Icon
        ? <img className='h-[20px]' src={currency.Icon} alt={alt} />
        : text ? alt + ' ' : alt}
      {text && <span className={currency.className}>{text}</span>}
    </div>
  )
}

export default Currency