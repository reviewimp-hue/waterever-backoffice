import { useTranslation } from "react-i18next";
import Sidebar from "./Sidebar";

export default function Layout({ children }) {
  const { t } = useTranslation();
  return (
    <div className="flex min-h-screen bg-we-soft-white">
      <Sidebar />

      <div className="flex-1 flex flex-col overflow-hidden">
        {/* TopBar */}
        <header className="h-14 bg-we-pure-white flex items-center justify-between px-10 shrink-0"
          style={{ borderBottom: "1px solid #E8E5E0" }}>
          <div />
          <div className="flex items-center gap-4">
            {/* Search */}
            <div className="relative">
              <input
                type="text"
                placeholder={t('common.search')}
                className="w-52 h-8 bg-we-soft-white text-sm font-sans text-we-charcoal placeholder-we-mid-gray
                  px-3 pr-8 rounded focus:outline-none focus:ring-0"
                style={{ border: "1px solid #E8E5E0" }}
              />
              <svg className="absolute right-2.5 top-2 w-4 h-4 text-we-mid-gray" fill="none" stroke="currentColor" strokeWidth={1.5} viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" d="m21 21-4.35-4.35M17 11A6 6 0 1 1 5 11a6 6 0 0 1 12 0Z" />
              </svg>
            </div>

            {/* Bell */}
            <button className="w-8 h-8 flex items-center justify-center rounded hover:bg-we-warm-white text-we-mid-gray hover:text-we-charcoal transition-colors">
              <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth={1.5} viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" d="M14.857 17.082a23.848 23.848 0 0 0 5.454-1.31A8.967 8.967 0 0 1 18 9.75V9A6 6 0 0 0 6 9v.75a8.967 8.967 0 0 1-2.312 6.022c1.733.64 3.56 1.085 5.455 1.31m5.714 0a24.255 24.255 0 0 1-5.714 0m5.714 0a3 3 0 1 1-5.714 0" />
              </svg>
            </button>

            {/* Avatar */}
            <button className="w-8 h-8 rounded-full bg-we-black text-we-soft-white text-xs font-sans font-medium flex items-center justify-center">
              WE
            </button>
          </div>
        </header>

        {/* Page Content */}
        <main className="flex-1 overflow-y-auto p-10">
          {children}
        </main>
      </div>
    </div>
  );
}
