import React from "react";
import { Gavel, LogOut, User, LayoutDashboard, Compass, Trophy, Settings } from "lucide-react";

interface NavbarProps {
  currentUser: { id: string; email: string; role: string; full_name: string } | null;
  onLogout: () => void;
  activeView: string;
  onViewChange: (view: string) => void;
}

export default function Navbar({ currentUser, onLogout, activeView, onViewChange }: NavbarProps) {
  return (
    <nav className="bg-slate-950 border-b border-slate-800 sticky top-0 z-40 text-slate-100" id="main-navigation">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          {/* Logo Brand Section */}
          <div className="flex items-center gap-3 cursor-pointer" onClick={() => onViewChange("dashboard")} id="brand-logo">
            <div className="p-2 bg-gradient-to-br from-amber-500 to-yellow-600 rounded-lg text-slate-950 shadow-md shadow-amber-500/20">
              <Gavel className="w-5 h-5 stroke-[2.5]" />
            </div>
            <div>
              <span className="font-sans font-bold text-lg tracking-tight bg-gradient-to-r from-amber-400 to-yellow-200 bg-clip-text text-transparent">
                AURA
              </span>
              <span className="text-xs text-slate-400 block -mt-1 font-mono uppercase tracking-widest">
                Auctions
              </span>
            </div>
          </div>

          {/* Navigation Links for Logged In User */}
          {currentUser && (
            <div className="hidden md:flex items-center gap-1" id="nav-actions">
              {currentUser.role === "Buyer" ? (
                <>
                  <button
                    onClick={() => onViewChange("dashboard")}
                    className={`flex items-center gap-2 px-3 h-10 rounded-lg text-sm font-medium transition-all duration-200 ${
                      activeView === "dashboard" || activeView.startsWith("auction-")
                        ? "bg-slate-800/80 text-amber-400 border border-slate-700"
                        : "text-slate-300 hover:bg-slate-900 hover:text-white"
                    }`}
                    id="nav-buyer-dashboard"
                  >
                    <Compass className="w-4 h-4" />
                    Explore Auctions
                  </button>
                  <button
                    onClick={() => onViewChange("my-bids")}
                    className={`flex items-center gap-2 px-3 h-10 rounded-lg text-sm font-medium transition-all duration-200 ${
                      activeView === "my-bids"
                        ? "bg-slate-800/80 text-amber-400 border border-slate-700"
                        : "text-slate-300 hover:bg-slate-900 hover:text-white"
                    }`}
                    id="nav-my-bids"
                  >
                    <LayoutDashboard className="w-4 h-4" />
                    My Bids
                  </button>
                  <button
                    onClick={() => onViewChange("won-auctions")}
                    className={`flex items-center gap-2 px-3 h-10 rounded-lg text-sm font-medium transition-all duration-200 ${
                      activeView === "won-auctions"
                        ? "bg-slate-800/80 text-amber-400 border border-slate-700"
                        : "text-slate-300 hover:bg-slate-900 hover:text-white"
                    }`}
                    id="nav-won"
                  >
                    <Trophy className="w-4 h-4" />
                    Won Assets
                  </button>
                </>
              ) : (
                <button
                  onClick={() => onViewChange("dashboard")}
                  className={`flex items-center gap-2 px-3 h-10 rounded-lg text-sm font-medium transition-all duration-200 ${
                    activeView === "dashboard"
                      ? "bg-slate-800/80 text-amber-400 border border-slate-700"
                      : "text-slate-300 hover:bg-slate-900 hover:text-white"
                  }`}
                  id="nav-admin-dashboard"
                >
                  <LayoutDashboard className="w-4 h-4" />
                  Admin Dashboard
                </button>
              )}

              <button
                onClick={() => onViewChange("profile")}
                className={`flex items-center gap-2 px-3 h-10 rounded-lg text-sm font-medium transition-all duration-200 ${
                  activeView === "profile"
                    ? "bg-slate-800/80 text-amber-400 border border-slate-700"
                    : "text-slate-300 hover:bg-slate-900 hover:text-white"
                }`}
                id="nav-profile"
              >
                <Settings className="w-4 h-4" />
                Profile
              </button>
            </div>
          )}

          {/* User Profile & Logout section */}
          <div className="flex items-center gap-3" id="nav-user-panel">
            {currentUser ? (
              <div className="flex items-center gap-3">
                <div className="hidden lg:flex flex-col text-right">
                  <span className="text-sm font-semibold text-slate-200">
                    {currentUser.full_name}
                  </span>
                  <span className="text-xxs text-slate-400 font-mono -mt-1">
                    {currentUser.email}
                  </span>
                </div>

                {/* Role badge */}
                <div className="flex items-center gap-1">
                  <span
                    className={`text-xxs font-mono uppercase font-bold px-2 py-1 rounded-md border ${
                      currentUser.role === "Admin"
                        ? "bg-amber-950/40 text-amber-400 border-amber-800/80"
                        : "bg-blue-950/40 text-blue-400 border-blue-800/80"
                    }`}
                    id="user-role-badge"
                  >
                    {currentUser.role}
                  </span>
                </div>

                <div className="h-6 w-px bg-slate-800"></div>

                <button
                  onClick={onLogout}
                  className="flex items-center justify-center p-2 rounded-lg bg-slate-900 text-slate-400 hover:text-rose-400 hover:bg-rose-950/20 border border-slate-800 transition-all duration-200"
                  title="Sign Out"
                  id="btn-logout"
                >
                  <LogOut className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <div className="flex items-center gap-2">
                <span className="text-sm text-slate-400 font-medium">
                  Welcome to AURA
                </span>
              </div>
            )}
          </div>
        </div>
      </div>
    </nav>
  );
}
