"use client";

import React, { createContext, useContext } from "react";

/** A navigation entry from the Contentful settings `menuCollection`. */
export interface MenuItem {
  title?: string;
  slug?: string;
  [key: string]: unknown;
}

interface MenuContextValue {
  menuData?: MenuItem[] | null;
}

const MenuContext = createContext<MenuContextValue | null>(null);

interface MenuProviderProps {
  children?: React.ReactNode;
  menuData?: MenuItem[] | null;
}

export const MenuProvider = ({ children, menuData }: MenuProviderProps) => {
  return (
    <MenuContext.Provider value={{ menuData }}>
      {children}
    </MenuContext.Provider>
  );
};

export const useMenuContext = (): MenuContextValue => {
  const context = useContext(MenuContext);
  if (!context) {
    throw new Error("useMenuContext must be used within a MenuProvider");
  }
  return context;
};
