import Decimal from 'decimal.js';
import moneyIcon from '/src/assets/images/money.svg'
import crystalsIcon from '/src/assets/images/crystal.svg'
import xpIcon from '/src/assets/images/xp.svg'
import crimsonMoneyIcon from '/src/assets/images/crimson-money.svg'
import gearIcon from '/src/assets/images/gear.svg'

// Types

interface CurrencyItem {
  Value: Decimal.Instance
  Base: Decimal.Instance
  Multis: Decimal.Instance
  Per: Decimal.Instance
  Formatted: string
  ActiveMultis: {
    [key: string]: Decimal.Value
  }
  ParticleColor: string
  Category: string
  Icon: string
  setState: (param: string) => void
  className: string
};

type CurrencyName = keyof typeof Currencies & string;

const Currencies = {
  Money: createCurrency('Money',
    'Basic', moneyIcon, "#529b5d",
    'text-green-600 font-bold font-[Comic_Neue]'
  ),
  Crystals: createCurrency('Crystals',
    'Basic', crystalsIcon, "#9261ce",
    'text-purple-600 font-medium font-[Jost]'
  ),
  XP: createCurrency('XP',
    'Secondary', xpIcon, "#3584c5",
    'text-sky-700 font-medium font-[Tektur]'
  ),
  'Crimson money': createCurrency('Crimson money',
    'Secondary', crimsonMoneyIcon, '#d31323',
    'text-rose-700 font-bold font-[Comic_Neue] text-50'
  ),
  Gears: createCurrency('Gears',
    'Secondary', gearIcon, '#605e5e',
    'text-zinc-600 font-medium font-[Arimo]'
  ),
} satisfies Record<string, CurrencyItem>;

function createCurrency(name: string, category: string, icon: string, particleColor: string, className: string): CurrencyItem {
  return {
    Value: Decimal(localStorage.getItem(name) ?? 0),
    Per: Decimal(0),
    Formatted: '0',
    Base: Decimal(0),
    Multis: Decimal(1),
    ActiveMultis: {},
    ParticleColor: particleColor,
    Category: category,
    Icon: icon,
    className: className,
    setState: () => {},
  };
}

// Functions

function setCurrency(name: CurrencyName, value: Decimal.Instance) {
  const currency = Currencies[name];
  currency.Value = value;
  const formatted = formatCurrency(value);
  currency.Formatted = formatted;
  currency.setState(formatted);
  localStorage.setItem(name, value.toString());
};

function getPer(name: CurrencyName) {
  const currency = Currencies[name];
  let amount = currency.Per;
  const activeMultis = currency.ActiveMultis;
  for (const key in activeMultis) {
    amount = amount.times(activeMultis[key]);
  };
  return amount;
}

function addCurrency(name: CurrencyName) {
  setCurrency(name, Currencies[name].Value.plus(getPer(name)));
}

type OptionalDecimal = Decimal.Instance | null

function addCurrencyCustom(name: CurrencyName, base?: OptionalDecimal, multis?: OptionalDecimal, respectActiveMultis: boolean = true) {
  const currency = Currencies[name];
  let amount = (base ?? currency.Base).times(multis ?? currency.Multis);
  if (respectActiveMultis) {
    const activeMultis = currency.ActiveMultis;
    for (const key in activeMultis) {
      amount = amount.times(activeMultis[key]);
    };
  };
  setCurrency(name, currency.Value.plus(amount));
}

function addBase(name: CurrencyName, amount: Decimal.Value) {
  const currency = Currencies[name];
  currency.Base = currency.Base.plus(amount)
  currency.Per = currency.Base.times(currency.Multis)
}

function addMulti(name: CurrencyName, amount: Decimal.Value) {
  const currency = Currencies[name];
  currency.Multis = currency.Multis.times(amount)
  currency.Per = currency.Base.times(currency.Multis)
}

function changeMulti(name: CurrencyName, key: string, amount: Decimal.Value) {
  Currencies[name].ActiveMultis[key] = amount
}
function deleteMulti(name: CurrencyName, key: string) {
  delete Currencies[name].ActiveMultis[key]
}

const SUFFIXES = ['', 'K', 'M', 'B', 'T', 'Qa', 'Qi', 'Sx', 'Sp', 'Oc', 'No', 'Dc', 'Vg'];

function formatCurrency(value: Decimal.Value, places = 2): string {
  const n = Decimal(value)
  let abs = n.abs();
  let tier = 0;

  while (abs.gte(1000) && tier < SUFFIXES.length - 1) {
    abs = abs.div(1000);
    tier++;
  }

  if (tier == 0) {
    let decimalPlaces = 5;
    if (abs.gte(1)) decimalPlaces--
    if (abs.gte(10)) decimalPlaces--
    if (abs.gte(100)) decimalPlaces--
    return n.toDecimalPlaces(decimalPlaces).toString();
  }

  let rounded = abs.toDecimalPlaces(places, Decimal.ROUND_HALF_UP);

  // if rounds 999.999K to 1000.00K
  if (rounded.gte(1000) && tier < SUFFIXES.length - 1) {
    rounded = rounded.div(1000).toDecimalPlaces(places, Decimal.ROUND_HALF_UP);
    tier++;
  }

  const sign = n.isNegative() && !rounded.isZero() ? '-' : '';
  return sign + rounded.toFixed(places) + SUFFIXES[tier];
}

// Testing

// setInterval(() => {
//   console.log(Currencies.Money.states)
// }, 500);

// setInterval(() => {
//   setCurrency('Money', Decimal(Math.random()*50_000_000_000_000_000_000_000_000_000))
// }, 3000);

export {
  Currencies, setCurrency, addCurrency, addCurrencyCustom, getPer,
  addBase, addMulti, changeMulti, deleteMulti,
  formatCurrency,
  type CurrencyName
}