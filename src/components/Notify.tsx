import { useSyncExternalStore } from 'react';

type NotifyType = 'default' | 'warn' | 'error';

interface Notification {
  id: number;
  text: string;
  type: NotifyType;
  leaving: boolean;
}

const ANIMATION_MS = 250; // duration-${ANIMATION_MS} and opacity is 175

let items: Notification[] = [];
let nextId = 0;

function getDuration(text: string) {
  return Math.min(Math.max(2000 + text.length * 50, 3000), 10000);
}

function setItems(next: Notification[]) {
  items = next;
  listeners.forEach((listener) => listener());
}

function dismiss(id: number) {
  if (!items.some(item => item.id === id && !item.leaving)) return;

  setItems(items.map(item => (item.id === id ? { ...item, leaving: true } : item)));
  setTimeout(() => setItems(items.filter((item) => item.id !== id)), ANIMATION_MS);
}

const SPAM_LIMIT = 3;
const SPAM_WINDOW_MS = 3000; // min notification duration
let lastText = '';
let lastCount = 0;
let start = 0;

function isSpam(text: string) {
  const now = Date.now();

  if (text !== lastText || now - start >= SPAM_WINDOW_MS) {
    lastText = text;
    lastCount = 0;
    start = now;
  }

  return ++lastCount > SPAM_LIMIT;
}
export function notify(text: string, type: NotifyType = 'default', duration = getDuration(text)) {
  if (isSpam(text)) return;

  const id = nextId++;
  setItems([...items, { id, text, type, leaving: false }]);
  setTimeout(() => dismiss(id), duration);
}

const classes: Record<NotifyType, string> = {
  default: 'bg-zinc-800',
  warn: 'bg-amber-700',
  error: 'bg-red-700',
}

const enterClasses = 'grid-rows-[1fr] ease-[cubic-bezier(0.34,1.2,0.64,1)] starting:grid-rows-[0fr] starting:translate-y-3 starting:scale-90 starting:opacity-0';
const leaveClasses = 'grid-rows-[0fr] ease-in scale-90 pointer-events-none';

const listeners = new Set<() => void>();

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

const getSnapshot = () => items;

export default function Notifications() {
  const list = useSyncExternalStore(subscribe, getSnapshot);

  return (
    <div className="fixed right-4 bottom-4 z-10 w-80 max-w-[calc(100vw-2rem)]">
      {list.map(({ id, text, type, leaving }) => (
        <div key={id}
          className={`grid origin-bottom-right transition-all duration-${ANIMATION_MS} motion-reduce:transition-none ${
            leaving ? leaveClasses : enterClasses
          }`}
        >
          {/* another div to animate opacity faster for nice effect */}
          <div
            className={`min-h-0 overflow-hidden transition-opacity duration-175 motion-reduce:transition-none ${
              leaving ? 'opacity-0' : 'opacity-100'
            }`}
          >
            <div className={`mt-2 ml-auto flex w-fit items-center gap-1.5 rounded-md py-1.5 pr-2 pl-2.5 text-white ${classes[type]}`}>
              <span className="min-w-0 wrap-anywhere">
                {text}
              </span>
              <button
                className="-my-1 -mr-2 -ml-1.5 shrink-0 cursor-pointer p-2 opacity-70 transition-opacity hover:opacity-100 focus-visible:opacity-100"
                onClick={() => dismiss(id)}
              >
                <svg className="block size-3.5" viewBox="0 0 14 14" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round">
                  <path d="M3 3l8 8M11 3l-8 8" />
                </svg>
              </button>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}