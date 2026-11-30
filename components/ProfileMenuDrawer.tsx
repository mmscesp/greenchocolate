'use client';

import type { ReactNode } from 'react';
import { Drawer, DrawerPanelContent } from './ui/drawer';

/**
 * Mobile profile drawer (vaul). Split out of UserProfileDropdown and loaded on first open, so vaul
 * is not part of every page's initial bundle (the dropdown lives in the navbar).
 */
export default function ProfileMenuDrawer({
  open,
  onOpenChange,
  title,
  description,
  children,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: ReactNode;
  description: ReactNode;
  children: ReactNode;
}) {
  return (
    <Drawer open={open} onOpenChange={onOpenChange}>
      <DrawerPanelContent
        title={title}
        description={description}
        overlayClassName="z-[110]"
        className="z-[120] glass-dropdown max-h-[90vh] rounded-t-[32px] border-t border-white/10 bg-[#07111b]/95 pb-8"
      >
        <div className="flex-1 overflow-y-auto custom-scrollbar">{children}</div>
      </DrawerPanelContent>
    </Drawer>
  );
}
