import { createContext, useContext, useState } from "react";

const RefreshContext = createContext();

export function RefreshProvider({ children }) {
  const [customersVersion, setCustomersVersion] = useState(0);
  const refreshCustomers = () => setCustomersVersion((v) => v + 1);
  return (
    <RefreshContext.Provider value={{ customersVersion, refreshCustomers }}>
      {children}
    </RefreshContext.Provider>
  );
}

export const useRefresh = () => useContext(RefreshContext);
