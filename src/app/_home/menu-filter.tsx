"use client";

import { Fragment, useRef, useState, type ReactNode } from "react";

type Group = {
  id: string;
  name: string;
  items: { id: number; text: string; available: boolean; card: ReactNode }[];
};

const normalize = (text: string) =>
  text.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().trim();

export function MenuFilter({ groups }: { groups: Group[] }) {
  const [query, setQuery] = useState("");
  const [onlyAvailable, setOnlyAvailable] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const term = normalize(query);
  const results = groups.map((group) => ({
    ...group,
    items: group.items.filter((item) =>
      (!onlyAvailable || item.available) && normalize(item.text).includes(term)
    ),
  })).filter((group) => group.items.length);
  const count = results.reduce((sum, group) => sum + group.items.length, 0);

  function clear() {
    setQuery("");
    setOnlyAvailable(false);
    input.current?.focus();
  }

  return (
    <>
      <div role="search" aria-label="Menú" className="mx-auto mt-8 flex max-w-2xl flex-col gap-2 sm:flex-row sm:items-center sm:gap-5">
        <input
          ref={input}
          type="search"
          aria-label="Buscar en el menú"
          placeholder="Buscar en el menú"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          className="min-h-12 min-w-0 flex-1 rounded-full border border-border bg-surface px-5 placeholder:text-muted focus-visible:outline-2 focus-visible:outline-brand"
        />
        <label className="inline-flex min-h-11 cursor-pointer items-center gap-3 self-center text-sm font-semibold">
          <input
            type="checkbox"
            role="switch"
            checked={onlyAvailable}
            onChange={(event) => setOnlyAvailable(event.target.checked)}
            className="peer sr-only"
          />
          <span aria-hidden="true" className="flex h-6 w-11 items-center rounded-full bg-muted p-1 after:size-4 after:rounded-full after:bg-white after:transition-transform peer-checked:bg-brand peer-checked:after:translate-x-5 peer-focus-visible:outline-2 peer-focus-visible:outline-offset-4 peer-focus-visible:outline-brand" />
          Solo disponibles
        </label>
      </div>
      <p role="status" className={count ? "sr-only" : "mt-8 text-center font-semibold [overflow-wrap:anywhere]"}>
        {count ? `${count} ${count === 1 ? "producto" : "productos"}` :
          query.trim() ? `No encontramos “${query.trim()}”` : "No hay productos disponibles."}
      </p>
      {!count ? (
        <button type="button" onClick={clear} className="mx-auto mt-4 block min-h-11 rounded-full bg-brand px-5 font-bold text-white">
          Limpiar filtros
        </button>
      ) : (
        <>
          <nav
            className="sticky top-16 z-20 -mx-4 mt-4 flex gap-2 overflow-x-auto bg-background/90 px-4 py-3 backdrop-blur [scrollbar-width:none] md:top-20 md:justify-center-safe"
            aria-label="Categorías del menú"
          >
            {results.map(({ id, name }) => (
              <a key={id} href={`#${id}`} className="inline-flex min-h-11 shrink-0 items-center rounded-full border border-brand/30 px-4 py-1.5 text-sm font-semibold text-brand-2 transition hover:border-brand hover:bg-brand hover:text-white dark:text-foreground">
                {name}
              </a>
            ))}
          </nav>
          <div className="mt-8 space-y-14">
            {results.map(({ id, name, items }) => (
              <div key={id} id={id} className="scroll-mt-40">
                <h3 className="flex items-center gap-3 font-display text-3xl text-brand-2 dark:text-brand-3">
                  {name}
                  <span className="h-px flex-1 bg-gradient-to-r from-brand/40 to-transparent" />
                </h3>
                <ul className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  {items.map((item) => <Fragment key={item.id}>{item.card}</Fragment>)}
                </ul>
              </div>
            ))}
          </div>
        </>
      )}
    </>
  );
}
