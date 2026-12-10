import { useRef, useState } from 'react';
import { Currencies, formatCurrency, getPer, type CurrencyName } from '../scripts/currencies.ts';
import Currency from './Currency.tsx';

type CurrencyRowProps = { 
  name: CurrencyName, 
  stateName: string, 
  size?: number, 
  showPer?: boolean
}

function CurrencyRow(props: CurrencyRowProps) {
  return props.showPer ? <CurrencyRowWithPer {...props} /> : <CurrencyRowPlain {...props} />
} // mega tiny optimization thats most likely not even not even an optiomization

function CurrencyRowPlain({ name, stateName, size }: CurrencyRowProps) {
  const currency = Currencies[name]

  const [state, setState] = useState(() => formatCurrency(currency.Value))
  currency.states[name + stateName] = setState

  return <Currency id={name} text={state} size={size} />
}

function CurrencyRowWithPer({ name, stateName, size }: CurrencyRowProps) {
  const currency = Currencies[name]

  const [state, setState] = useState(() => formatCurrency(currency.Value))
  const [perSecond, setPerSecond] = useState(() => formatCurrency(getPer(name)))
  const hoveredRef = useRef(false)

  currency.states[name + stateName] = (value: React.SetStateAction<string>) => {
    setState(value)
    if (hoveredRef.current) setPerSecond(formatCurrency(getPer(name)))
  }

  return (
    <div
      className="group flex justify-between items-center gap-2 cursor-default"
      onPointerEnter={() => {
        hoveredRef.current = true
        setPerSecond(formatCurrency(getPer(name)))
      }}
      onPointerLeave={() => { hoveredRef.current = false }}
    >
      <Currency id={name} text={state} size={size} />
      <span
        className={`text-xs font-semibold whitespace-nowrap shrink-0 mr-2 mt-0.5
        opacity-0 -translate-x-1 transition-[opacity,translate] duration-500
        group-hover:opacity-100 group-hover:translate-x-0 ${currency.className}`}
      >
        +{perSecond}/s
      </span>
    </div>
  )
}

export default CurrencyRow