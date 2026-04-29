import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import Layout from "./components/Layout";
import { RefreshProvider } from "./context/RefreshContext";

// Legacy routes (kept for direct access)
import LeadGeneration from "./pages/LeadGeneration";
import LeadResults    from "./pages/LeadResults";
import CRM            from "./pages/CRM";

// Pages
import Dashboard     from "./pages/Dashboard";
import Finance       from "./pages/Finance";
import SalesCRM      from "./pages/SalesCRM";
import Quotes        from "./pages/Quotes";
import Customers     from "./pages/Customers";
import WhatsAppInbox from "./pages/WhatsAppInbox";
import Marketing          from "./pages/Marketing";
import MarketIntelligence from "./pages/MarketIntelligence";
import SupplyChain   from "./pages/SupplyChain";
import HR            from "./pages/HR";
import Settings      from "./pages/Settings";

export default function App() {
  return (
    <RefreshProvider>
    <BrowserRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
      <Layout>
        <Routes>
          <Route path="/"                element={<Navigate to="/dashboard" replace />} />
          <Route path="/dashboard"       element={<Dashboard />} />
          <Route path="/finance"         element={<Navigate to="/finance/pl" replace />} />
          <Route path="/finance/:tab"    element={<Finance />} />
          <Route path="/sales"           element={<Navigate to="/sales/leads" replace />} />
          <Route path="/sales/:tab"      element={<SalesCRM />} />
          <Route path="/quotes"          element={<Quotes />} />
          <Route path="/crm"             element={<CRM />} />
          <Route path="/leads"           element={<LeadGeneration />} />
          <Route path="/leads/results"   element={<LeadResults />} />
          <Route path="/customers"       element={<Customers />} />
          <Route path="/whatsapp"        element={<WhatsAppInbox />} />
          <Route path="/marketing"              element={<Navigate to="/marketing/overview" replace />} />
          <Route path="/marketing/:tab"         element={<Marketing />} />
          <Route path="/market-intelligence"    element={<Navigate to="/market-intelligence/articles" replace />} />
          <Route path="/market-intelligence/:tab" element={<MarketIntelligence />} />
          <Route path="/supply-chain"    element={<SupplyChain />} />
          <Route path="/hr"              element={<HR />} />
          <Route path="/settings"        element={<Settings />} />
          <Route path="*"               element={<Navigate to="/dashboard" replace />} />
        </Routes>
      </Layout>
    </BrowserRouter>
    </RefreshProvider>
  );
}
