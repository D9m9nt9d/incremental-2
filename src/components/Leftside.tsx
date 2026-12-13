import Decimal from 'decimal.js';
import { useEffect, useRef, useState } from 'react';
import { Currencies, formatCurrency, getPer, setCurrency, type CurrencyName } from '../scripts/currencies.ts';
import { setLevel } from '../scripts/upgrades.tsx';

import arrowUp from '/src/assets/images/arrow-up.svg'
import Currency from './Currency.tsx';

function CurrencyRow({ name }: { name: CurrencyName }) {
  const currency = Currencies[name]

  const [state, setState] = useState(() => formatCurrency(currency.Value))
  const [perSecond, setPerSecond] = useState(() => formatCurrency(getPer(name)))
  const hoveredRef = useRef(false)

  currency.setState = (value: React.SetStateAction<string>) => {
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
      <Currency id={name} text={state} size={5.5} />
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

function CurrencyList(
  { name, currencies }: { name: string, currencies: CurrencyName[] }
) {
  const [hideRows, setHideRows] = useState(false)
  const [mounted, setMounted] = useState(true)

  function toggle() {
    if (hideRows) {
      setMounted(true)
      setHideRows(false)
    } else {
      setHideRows(true)
    }
  }

  function onTransitionEnd(e: React.TransitionEvent<HTMLDivElement>) {
    if (
      hideRows &&
      e.target === e.currentTarget &&
      e.propertyName === 'grid-template-rows'
    ) {
      setMounted(false)
    }
  }

  return (
    <div>
      <button
        className="min-w-29 flex justify-between items-center gap-2 font-bold text-white
          bg-zinc-800 rounded-sm px-2 py-1 mb-0.2 cursor-pointer hover:bg-zinc-700 duration-150"
        onClick={toggle} aria-expanded={!hideRows}
      >
        {name}
        <img
          src={arrowUp} alt=""
          className={`w-3 h-3 transition-transform duration-300 translate-y-px 
            ${hideRows ? 'rotate-180' : ''}`}
        />
      </button>

      <div
        inert={hideRows} // no interaction
        onTransitionEnd={onTransitionEnd}
        className={`grid transition-[grid-template-rows,opacity] duration-300 ease-in-out 
          ${hideRows ? 'grid-rows-[0fr] opacity-0' : 'grid-rows-[1fr] opacity-100'}`}
      >
        <div className="overflow-hidden">
          {mounted && currencies.map(currencyName => (
            <CurrencyRow
              key={currencyName}
              name={currencyName}
            />
          ))}
        </div>
      </div>
    </div>
  )
}

function Leftside() {
  const [testingMode, setTestingMode] = useState(false)

  const Dropdowns: any = {}

  for (const currency in Currencies) {
    const key = currency as CurrencyName;
    const info = Currencies[key];

    const dropdown: string[] = Dropdowns[info.Category] || [];
    dropdown.push(key);
    Dropdowns[info.Category] = dropdown;
  }

  const lists = []

  for (const name in Dropdowns) {
    lists.push(<CurrencyList
      currencies={Dropdowns[name]}
      name={name}
      key={name}
    />)
  }

  return (
    <div className="w-46 fixed left-1 top-1 z-5 rounded-md bg-zinc-100 p-1 flex flex-col gap-1"
      onContextMenu={(e) => {
        e.preventDefault();
        setTestingMode(t => !t);
      }}
    >
      {lists}
      {testingMode && <TestingMode />}
    </div>
  )
}

export default Leftside



function TestingMode() {
  const [currencyName, setCurrencyName] = useState<CurrencyName>('Money')
  const [amount, setAmount] = useState<number | string>(0.3)
  const [picking, setPicking] = useState(false);
  const [cc, setCC] = useState(false);

  function onCC() {
    if (cc) {
      localStorage.clear();
      location.reload();
    } else {
      setCC(true);
    }
  }

  useEffect(() => {
    if (cc) {
      const id = setTimeout(() => setCC(false), 2500);
      return () => clearTimeout(id);
    }
  }, [cc])

  useEffect(() => {
    if (!picking) return;

    const handleClick = (e: MouseEvent) => {
      const upgrade = (e.target as Element).closest('[id^="#"]');
      if (!upgrade) return;

      e.preventDefault();
      e.stopPropagation();

      const id = upgrade.id;
      setLevel(id, Math.round(amount as number));
    };

    document.addEventListener("click", handleClick, true);
    return () => document.removeEventListener("click", handleClick, true);
  }, [picking, amount]);

  return (
    <div className="ml-1 mt-4 flex flex-col gap-2"
      onContextMenu={(e) => {
        e.stopPropagation();
        e.preventDefault();
      }}
    >
      <p className='text-center font-medium leading-2'>Testing menu</p>
      <select
        className="border-2 border-gray-400 bg-gray-200 px-2 py-1"
        value={currencyName}
        onChange={e => setCurrencyName(e.target.value as CurrencyName)}
      >
        {Object.keys(Currencies).map(name => (
          <option key={name} value={name}>{name}</option>
        ))}
      </select>
      <input
        className="border-2 border-gray-400 bg-gray-200 px-2 py-1"
        type="number"
        placeholder="Amount"
        value={amount}
        onChange={e => setAmount(e.target.value)}
      />
      <button
        className="cursor-pointer bg-gray-300 px-2 py-1"
        onClick={() => { for (const name in Currencies) setCurrency(name as CurrencyName, Decimal(amount)) }}
      >Set all
      </button>
      <button
        className="cursor-pointer bg-gray-300 px-2 py-1"
        onClick={() => setCurrency(currencyName, Decimal(amount))}>
        Set
      </button>
      <button
        className="cursor-pointer bg-gray-300 px-2 py-1"
        onClick={() =>
          setCurrency(currencyName, Currencies[currencyName].Value.plus(Decimal(amount)))}
        onContextMenu={() =>
          setCurrency(currencyName, Currencies[currencyName].Value.plus(Decimal(amount).times(10)))}
      >Add
      </button>
      <button
        className="cursor-pointer bg-gray-300 px-2 py-1"
        onClick={() =>
          setCurrency(currencyName, Currencies[currencyName].Value.minus(Decimal(amount)))}
        onContextMenu={() =>
          setCurrency(currencyName, Currencies[currencyName].Value.minus(Decimal(amount).times(10)))}
      >Remove
      </button>
      <button
        className={`cursor-pointer px-2 py-1 ${picking ? "bg-gray-500" : "bg-gray-300"}`}
        onClick={() => setPicking((p) => !p)}>
        {picking ? "Stop setting lvl" : "Set upgrade lvl"}
      </button>
      <button
        className="cursor-pointer bg-gray-300 px-2 py-1"
        onClick={onCC}>
        {cc ? 'Are you sure?' : 'Clear local storage'}
      </button>
    </div>
  )
}