import { NavLink } from "react-router-dom";
import { useTranslation } from "react-i18next";
import logo from "../assets/logo waterever transp.png";
import LanguageSelector from "./LanguageSelector";
import {
  LayoutDashboard,
  Wallet,
  ShoppingBag,
  FileText,
  Users,
  MessageCircle,
  Megaphone,
  TrendingUp,
  Package,
  UserCheck,
  Settings,
} from "lucide-react";

const NAV_ITEMS = [
  { to: "/dashboard",    key: "nav.dashboard",    Icon: LayoutDashboard },
  { to: "/finance",      key: "nav.finance",      Icon: Wallet },
  { to: "/sales",        key: "nav.sales",        Icon: ShoppingBag },
  { to: "/quotes",       key: "nav.quotes",       Icon: FileText },
  { to: "/customers",    key: "nav.customers",    Icon: Users },
  { to: "/whatsapp",     key: "nav.whatsapp",     Icon: MessageCircle },
  { to: "/marketing",            key: "nav.marketing",           Icon: Megaphone },
  { to: "/market-intelligence",  key: "nav.market_intelligence", Icon: TrendingUp },
  { to: "/supply-chain",         key: "nav.supply_chain",        Icon: Package },
  { to: "/hr",           key: "nav.hr",           Icon: UserCheck },
  { to: "/settings",     key: "nav.settings",     Icon: Settings },
];

export default function Sidebar() {
  const { t } = useTranslation();

  return (
    <aside className="flex flex-col w-64 min-h-screen bg-we-warm-white px-0 py-8 shrink-0">

      {/* Logo */}
      <div className="px-6 mb-8 flex items-center gap-3">
        <img
          src={logo}
          alt="Water Ever"
          className="w-14 h-14 object-contain"
        />
        <div>
          <span className="font-display font-light text-lg tracking-widest text-we-black block leading-tight">
            Water Ever
          </span>
          <p className="font-sans text-2xs tracking-widest uppercase text-we-mid-gray mt-0.5">
            Backoffice
          </p>
        </div>
      </div>

      {/* Navigation */}
      <nav className="flex flex-col gap-0.5">
        {NAV_ITEMS.map(({ to, key, Icon }) => (
          <NavLink
            key={to}
            to={to}
            className={({ isActive }) =>
              [
                "relative flex items-center gap-3 px-6 py-3",
                "font-sans text-sm tracking-wide",
                "transition-colors duration-150",
                isActive
                  ? "bg-we-black text-we-soft-white border-l-2 border-we-gold pl-[22px]"
                  : "text-we-charcoal border-l-2 border-transparent pl-[22px] hover:bg-we-light-gray",
              ].join(" ")
            }
          >
            {({ isActive }) => (
              <>
                <Icon size={16} className={isActive ? "text-we-soft-white" : "text-we-mid-gray"} />
                {t(key)}
              </>
            )}
          </NavLink>
        ))}
      </nav>

      {/* Language selector + version */}
      <div className="mt-auto px-6 space-y-3">
        <LanguageSelector />
        <p className="font-sans text-2xs text-we-mid-gray tracking-widest uppercase">
          v0.2.0
        </p>
      </div>
    </aside>
  );
}
