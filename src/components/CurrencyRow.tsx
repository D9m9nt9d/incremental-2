import { useState } from 'react';
import { Currencies, formatCurrency, type CurrencyName } from '../scripts/currencies.ts';
import Currency from './Currency.tsx';

function CurrencyRow(
  { name, stateName, size }: { name: CurrencyName, stateName: string, size?: number },
) {
  const [state, setState] = useState(formatCurrency(Currencies[name].Value))

  const currency = Currencies[name]
  currency.states[name + stateName] = setState

  return (
    <Currency
      id={name}
      text={state}
      size={size}
    />
  );
}

export default CurrencyRow