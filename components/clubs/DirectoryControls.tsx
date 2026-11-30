'use client';

import { forwardRef, useRef, type ButtonHTMLAttributes, type ReactNode } from 'react';
import * as DialogPrimitive from '@radix-ui/react-dialog';
import * as PopoverPrimitive from '@radix-ui/react-popover';
import { Check, ChevronDown, Search, X } from 'lucide-react';
import { cn } from '@/lib/utils';

/**
 * Directory controls: one chip language for the desktop filter bar and the mobile chip row,
 * a search field, and menus that are popovers on desktop and bottom sheets on phones.
 */

const focusRing = 'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 focus-visible:ring-offset-[#0b1220]';

export interface FilterChipProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  active?: boolean;
  icon?: ReactNode;
  /** Small count bubble (active filters inside a menu, or results for a tag). */
  badge?: number | null;
  /** Menu trigger: trailing chevron. */
  menu?: boolean;
}

/** 40px pill. Active = solid teal; menus get a chevron; never a different height or radius. */
export const FilterChip = forwardRef<HTMLButtonElement, FilterChipProps>(function FilterChip(
  { active = false, icon, badge, menu = false, className, children, type = 'button', ...props },
  ref
) {
  return (
    <button
      ref={ref}
      type={type}
      aria-pressed={menu ? undefined : active}
      className={cn(
        'inline-flex h-10 shrink-0 select-none items-center gap-1.5 whitespace-nowrap rounded-full border px-3.5 text-[14px] font-medium leading-none transition-[background-color,border-color,color,transform] duration-150 active:scale-[0.97] motion-reduce:transition-none motion-reduce:active:scale-100',
        active
          ? 'border-brand bg-brand text-[#04151a] hover:bg-brand-light'
          : 'border-white/[0.12] bg-white/[0.04] text-zinc-200 hover:border-white/[0.28] hover:bg-white/[0.07] hover:text-white',
        focusRing,
        className
      )}
      {...props}
    >
      {icon}
      {children}
      {typeof badge === 'number' && badge > 0 ? (
        <span
          className={cn(
            'inline-flex h-5 min-w-[1.25rem] items-center justify-center rounded-full px-1 text-[11px] font-bold tabular-nums',
            active ? 'bg-[#04151a]/85 text-white' : 'bg-brand text-[#04151a]'
          )}
        >
          {badge}
        </span>
      ) : null}
      {menu ? <ChevronDown className={cn('-mr-0.5 h-4 w-4 shrink-0', active ? 'opacity-80' : 'text-zinc-400')} aria-hidden="true" /> : null}
    </button>
  );
});

export function SearchField({
  value,
  onChange,
  onSubmit,
  label,
  placeholder,
  clearLabel,
  className,
}: {
  value: string;
  onChange: (value: string) => void;
  onSubmit?: () => void;
  label: string;
  placeholder: string;
  clearLabel: string;
  className?: string;
}) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  return (
    <form
      role="search"
      className={cn('relative', className)}
      onSubmit={(event) => {
        event.preventDefault();
        inputRef.current?.blur();
        onSubmit?.();
      }}
    >
      <label className="block">
        <span className="sr-only">{label}</span>
        <Search className="pointer-events-none absolute left-3.5 top-1/2 h-[1.125rem] w-[1.125rem] -translate-y-1/2 text-zinc-400" aria-hidden="true" />
        <input
          ref={inputRef}
          type="search"
          inputMode="search"
          enterKeyHint="search"
          autoComplete="off"
          value={value}
          maxLength={80}
          onChange={(event) => onChange(event.target.value)}
          placeholder={placeholder}
          className="h-11 w-full rounded-full border border-white/[0.12] bg-white/[0.06] pl-10 pr-11 text-[15px] text-white outline-none transition-colors placeholder:text-zinc-400 hover:border-white/[0.22] focus:border-brand/80 focus:bg-white/[0.08] focus:ring-2 focus:ring-brand/30 [&::-webkit-search-cancel-button]:hidden"
        />
      </label>
      {value ? (
        <button
          type="button"
          aria-label={clearLabel}
          onClick={() => {
            onChange('');
            inputRef.current?.focus();
          }}
          className={cn(
            'absolute right-1 top-1/2 inline-flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full text-zinc-400 transition-colors hover:bg-white/10 hover:text-white',
            focusRing
          )}
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
      ) : null}
    </form>
  );
}

/* ------------------------------------------------------------------------------------------------
 * Sheet (bottom drawer on phones, centred panel on desktop) and responsive menu
 * ---------------------------------------------------------------------------------------------- */

export function Sheet({
  open,
  onOpenChange,
  title,
  description,
  children,
  footer,
  closeLabel,
  className,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description?: string;
  children: ReactNode;
  footer?: ReactNode;
  closeLabel: string;
  className?: string;
}) {
  return (
    <DialogPrimitive.Root open={open} onOpenChange={onOpenChange}>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay className="fixed inset-0 z-[80] bg-[#03070c]/70 backdrop-blur-[2px] data-[state=open]:animate-in data-[state=open]:fade-in-0 motion-reduce:animate-none" />
        <DialogPrimitive.Content
          className={cn(
            'fixed inset-x-0 bottom-0 z-[81] flex max-h-[min(88svh,46rem)] flex-col rounded-t-[1.75rem] border border-b-0 border-white/[0.1] bg-[#0c131d] text-white shadow-[0_-24px_80px_rgba(0,0,0,0.6)] outline-none',
            'data-[state=open]:animate-in data-[state=open]:slide-in-from-bottom-8 data-[state=open]:duration-300 motion-reduce:animate-none',
            'lg:inset-x-auto lg:bottom-auto lg:left-1/2 lg:top-1/2 lg:w-[38rem] lg:-translate-x-1/2 lg:-translate-y-1/2 lg:rounded-[1.5rem] lg:border-b lg:data-[state=open]:slide-in-from-bottom-0 lg:data-[state=open]:zoom-in-95',
            className
          )}
        >
          <div className="mx-auto mt-2.5 h-1.5 w-10 shrink-0 rounded-full bg-white/20 lg:hidden" aria-hidden="true" />
          <div className="flex shrink-0 items-center justify-between gap-4 px-5 pb-3 pt-3 lg:pt-5">
            <DialogPrimitive.Title className="text-[17px] font-semibold text-white">{title}</DialogPrimitive.Title>
            <DialogPrimitive.Close
              aria-label={closeLabel}
              className={cn('-mr-2 inline-flex h-10 w-10 items-center justify-center rounded-full text-zinc-400 transition-colors hover:bg-white/10 hover:text-white', focusRing)}
            >
              <X className="h-5 w-5" aria-hidden="true" />
            </DialogPrimitive.Close>
          </div>
          {description ? <DialogPrimitive.Description className="sr-only">{description}</DialogPrimitive.Description> : null}
          <div className="no-scrollbar min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 pb-5">{children}</div>
          {footer ? (
            <div className="shrink-0 border-t border-white/[0.08] px-5 pb-[calc(1rem+env(safe-area-inset-bottom,0px))] pt-3 lg:pb-4">{footer}</div>
          ) : null}
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}

/** Popover anchored to its chip on desktop; the same content as a bottom sheet on phones. */
export function ResponsiveMenu({
  desktop,
  open,
  onOpenChange,
  trigger,
  title,
  closeLabel,
  children,
  align = 'start',
}: {
  desktop: boolean;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** A FilterChip (forwards ref + props). */
  trigger: ReactNode;
  title: string;
  closeLabel: string;
  children: ReactNode;
  align?: 'start' | 'end';
}) {
  if (desktop) {
    return (
      <PopoverPrimitive.Root open={open} onOpenChange={onOpenChange}>
        <PopoverPrimitive.Trigger asChild>{trigger}</PopoverPrimitive.Trigger>
        <PopoverPrimitive.Portal>
          <PopoverPrimitive.Content
            align={align}
            sideOffset={8}
            collisionPadding={16}
            aria-label={title}
            className="no-scrollbar z-[80] max-h-[min(70vh,34rem)] w-[19rem] overflow-y-auto rounded-2xl border border-white/[0.1] bg-[#0c131d]/[0.98] p-1.5 text-white shadow-[0_24px_60px_-12px_rgba(0,0,0,0.8)] outline-none backdrop-blur-xl data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=open]:zoom-in-95 data-[side=bottom]:slide-in-from-top-1 motion-reduce:animate-none"
          >
            {children}
          </PopoverPrimitive.Content>
        </PopoverPrimitive.Portal>
      </PopoverPrimitive.Root>
    );
  }
  return (
    <>
      <span onClickCapture={() => onOpenChange(true)} className="contents">
        {trigger}
      </span>
      <Sheet open={open} onOpenChange={onOpenChange} title={title} closeLabel={closeLabel}>
        <div className="-mx-2">{children}</div>
      </Sheet>
    </>
  );
}

/** A selectable row inside a menu (area, sort): 44px, check when selected. */
export function MenuOption({
  selected,
  onSelect,
  children,
  count,
  level = 0,
  disabled = false,
}: {
  selected: boolean;
  onSelect: () => void;
  children: ReactNode;
  count?: number;
  /** 1 = indented barri under its district. */
  level?: 0 | 1;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      disabled={disabled}
      onClick={onSelect}
      className={cn(
        'flex min-h-[2.75rem] w-full items-center gap-3 rounded-xl px-3 text-left text-[14px] transition-colors disabled:pointer-events-none disabled:opacity-40',
        level === 1 ? 'pl-7 text-zinc-300' : 'font-semibold text-white',
        selected ? 'bg-brand/[0.12] text-white' : 'hover:bg-white/[0.06]',
        'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-brand'
      )}
    >
      <span className="min-w-0 flex-1 truncate">{children}</span>
      {typeof count === 'number' ? <span className="shrink-0 text-[13px] font-medium tabular-nums text-zinc-500">{count}</span> : null}
      <Check className={cn('h-4 w-4 shrink-0 text-brand', selected ? 'opacity-100' : 'opacity-0')} aria-hidden="true" />
    </button>
  );
}
