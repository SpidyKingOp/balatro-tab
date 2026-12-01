import en from "./locales/en.json";

type Strings = typeof en;
type Key = Exclude<keyof Strings, "greetings">;

document.documentElement.lang = "en";

/** The string for `key`, with `{name}` placeholders filled from `vars`. */
export function t(key: Key, vars?: Record<string, string | number>) {
    const text = en[key];
    return vars ? text.replace(/\{(\w+)\}/g, (m: string, name: string) => String(vars[name] ?? m)) : text;
}

/** Greeting pools in English. */
export function greetingTable<T extends Record<string, string[]>>(fallback: T): T {
    const table = (en.greetings ?? {}) as Partial<Record<keyof T, string[]>>;
    return Object.fromEntries(
        Object.entries(fallback).map(([pool, lines]) => {
            const own = table[pool as keyof T]?.filter(Boolean);
            return [pool, own?.length ? own : lines];
        }),
    ) as T;
}
