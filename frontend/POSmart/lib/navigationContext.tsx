import { createContext, ReactNode, useContext, useState } from "react";
import { Href } from "expo-router";

type NavContextType = {
  selectedPath: Href;
  setSelectedPath: (p: Href) => void;
};

// Define the context
const NavigationContext = createContext<NavContextType | null>(null)

type NavigationProviderProps = {
  children: ReactNode;
};

// Define the provider
export function NavigationProvider({ children }: NavigationProviderProps) {
  const [selectedPath, setSelectedPath] = useState<Href>("/(tabs)/menu");

  return (
    <NavigationContext.Provider value={{selectedPath, setSelectedPath}}>
      {children}
    </NavigationContext.Provider>
  );
}

// Define the hook *after* the context definition
export function useNavigationPath() {
  // This line accesses the *already defined* NavigationContext constant
  const ctx = useContext(NavigationContext); 
  if (!ctx) throw new Error("useNavigationPath must be inside <NavigationProvider>");
  return ctx;
}
