import { FileCheck2, LogOut } from "lucide-react";
import { useAuth } from "../context/AuthContext";

export function Navbar() {
  const { user, logout } = useAuth();

  return (
    <header className="sticky top-0 z-20 bg-white/80 backdrop-blur border-b border-slate-200">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="p-1.5 rounded-lg bg-indigo-50 text-indigo-600 border border-indigo-100">
            <FileCheck2 className="w-4 h-4" />
          </div>
          <span className="font-semibold text-slate-900 text-sm sm:text-base">
            ATS Analyzer V2
          </span>
        </div>

        <div className="flex items-center gap-4">
          {user && (
            <span className="text-xs sm:text-sm text-slate-600 hidden sm:inline">
              {user.full_name}
            </span>
          )}
          <button
            onClick={logout}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 hover:text-slate-900 px-3 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 transition-colors"
          >
            <LogOut className="w-3.5 h-3.5" />
            Sign out
          </button>
        </div>
      </div>
    </header>
  );
}
