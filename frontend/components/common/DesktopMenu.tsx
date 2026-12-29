'use client';

import Link from 'next/link';
import { useEffect, useId, useRef, useState } from 'react';
import type { MenuEntry } from './menuTypes';
import { localizedHref } from '@/utils/site';

interface DesktopMenuProps {
  menuItems: MenuEntry[];
}

type OpenDropdown = { index: number; mode: 'hover' | 'explicit' };

export default function DesktopMenu({ menuItems }: DesktopMenuProps) {
  const [open, setOpen] = useState<OpenDropdown | null>(null);
  const listRef = useRef<HTMLUListElement>(null);
  const triggerRefs = useRef<Record<number, HTMLButtonElement | null>>({});
  const id = useId();

  useEffect(() => {
    if (!open) return;
    const handlePointerDown = (event: PointerEvent) => {
      if (!listRef.current?.contains(event.target as Node)) setOpen(null);
    };
    const handleEscape = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      // Do not steal focus from a different control outside the navigation.
      if (triggerRefs.current[open.index]?.parentElement?.contains(document.activeElement)) {
        event.preventDefault();
        triggerRefs.current[open.index]?.focus();
      }
      setOpen(null);
    };
    document.addEventListener('pointerdown', handlePointerDown);
    document.addEventListener('keydown', handleEscape);
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown);
      document.removeEventListener('keydown', handleEscape);
    };
  }, [open]);

  return (
    <ul ref={listRef} className="menu menu-horizontal items-center justify-center gap-6 px-0 py-0 m-0 h-full text-lg">
      {menuItems.map((item, index) => {
        const expanded = open?.index === index;
        const submenuId = `${id}-submenu-${index}`;
        return item.type === 'dropdown' ? (
          <li
            key={item.label}
            className="relative flex items-center justify-center h-full"
            onPointerEnter={(event) => {
              if (event.pointerType !== 'mouse') return;
              // Mouse movement must not hide a submenu containing keyboard focus.
              setOpen((previous) => {
                if (previous?.index === index || previous?.mode === 'explicit') return previous;
                if (previous && triggerRefs.current[previous.index]?.parentElement?.contains(document.activeElement)) return previous;
                return { index, mode: 'hover' };
              });
            }}
            onPointerLeave={(event) => {
              if (event.pointerType !== 'mouse' || event.currentTarget.contains(document.activeElement)) return;
              setOpen((previous) => previous?.index === index && previous.mode === 'hover' ? null : previous);
            }}
            onBlur={(event) => {
              if (!event.currentTarget.contains(event.relatedTarget as Node | null)) {
                setOpen((previous) => previous?.index === index ? null : previous);
              }
            }}
          >
            <button
              ref={(element) => { triggerRefs.current[index] = element; }}
              type="button"
              className="flex items-center justify-center gap-1 px-3 py-2 font-medium hover:text-primary focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
              aria-expanded={expanded}
              aria-controls={submenuId}
              onClick={() => setOpen((previous) => previous?.index === index && previous.mode === 'explicit'
                ? null : { index, mode: 'explicit' })}
            >
              {item.label}
              <svg aria-hidden="true" xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="m19 9-7 7-7-7" />
              </svg>
            </button>
            <ul
              id={submenuId}
              hidden={!expanded}
              className={`menu menu-lg absolute items-center left-1/2 -translate-x-1/2 top-3/4 mt-2 w-80 space-y-1 rounded-box bg-[rgba(0,0,0,0.6)] shadow ${expanded ? 'visible opacity-100' : 'hidden'}`}
            >
              {(item.submenuItems ?? []).map(({ label, href }) => (
                <li className="w-full" key={label}>
                  <Link href={localizedHref(href)} className="px-2 py-3 text-white hover:text-primary hover:font-bold focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary" onClick={() => setOpen(null)}>
                    {label}
                  </Link>
                </li>
              ))}
            </ul>
          </li>
        ) : (
          <li key={item.label}>
            <Link href={localizedHref(item.href)} className="px-3 py-2 font-medium text-white hover:text-primary hover:font-bold focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary" onClick={() => setOpen(null)}>
              {item.label}
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
