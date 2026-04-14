import { NavLink } from "react-router-dom";
import logo from "../assets/logo waterever transp.png";
import {
  LayoutDashboard,
  Wallet,
  ShoppingBag,
  Users,
  MessageCircle,
  Megaphone,
  Package,
  UserCheck,
  Settings,
} from "lucide-react";

const NAV_ITEMS = [
  { to: "/dashboard",    label: "Dashboard",      Icon: LayoutDashboard },
  { to: "/finance",      label: "Finance",        Icon: Wallet },
  { to: "/sales",        label: "Sales & CRM",    Icon: ShoppingBag },
  { to: "/customers",    label: "Customers",      Icon: Users },
  { to: "/whatsapp",     label: "WhatsApp Inbox", Icon: MessageCircle },
  { to: "/marketing",    label: "Marketing",      Icon: Megaphone },
  { to: "/supply-chain", label: "Supply Chain",   Icon: Package },
  { to: "/hr",           label: "HR",             Icon: UserCheck },
  { to: "/settings",     label: "Settings",       Icon: Settings },
];

export default function Sidebar() {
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
        {NAV_ITEMS.map(({ to, label, Icon }) => (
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
                {label}
              </>
            )}
          </NavLink>
        ))}
      </nav>

      {/* Bottom spacer / version */}
      <div className="mt-auto px-6">
        <p className="font-sans text-2xs text-we-mid-gray tracking-widest uppercase">
          v0.2.0
        </p>
      </div>
    </aside>
  );
}
