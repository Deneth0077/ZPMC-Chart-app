'use client';

import React from 'react';
import { useOrgStore } from '@/store/useOrgStore';
import {
  Bell,
  Search,
  Contrast,
  Network
} from 'lucide-react';

interface DashboardHeaderProps {
  onToggleLog: () => void;
}

export default function DashboardHeader({ onToggleLog }: DashboardHeaderProps) {
  const {
    companyName,
    logo,
    searchQuery,
    setSearchQuery
  } = useOrgStore();

  return (
    <div className="h-14 bg-white border-b border-slate-200 flex items-center justify-between px-6 select-none font-sans text-slate-800 z-30 transition-colors duration-300">
      
      {/* Brand Logo and Title */}
      <div className="flex items-center gap-2.5">
        <div className="h-8 w-8 bg-[#6366f1] rounded-lg flex items-center justify-center shadow-sm">
          {logo ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={logo} alt="Logo" className="h-full w-full object-contain p-0.5 rounded-lg" />
          ) : (
            <Network className="h-4.5 w-4.5 text-white" />
          )}
        </div>
        <div className="flex items-center gap-1.5">
          <span className="font-extrabold text-[15px] text-slate-800 tracking-tight">ZPMC Lanka</span>
        </div>
      </div>

      {/* Centered Search Pill */}
      <div className="w-96 max-w-lg relative">
        <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-slate-400">
          <Search className="h-4 w-4" />
        </span>
        <input
          type="text"
          className="w-full pl-9 pr-8 py-1.5 text-xs bg-slate-100/80 border border-transparent rounded-full focus:outline-none focus:bg-white focus:border-slate-200 text-slate-800 placeholder-slate-400 transition"
          placeholder="Search organization..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
        />
        {searchQuery && (
          <button
            onClick={() => setSearchQuery('')}
            className="absolute inset-y-0 right-0 pr-3 flex items-center text-slate-400 hover:text-slate-700 cursor-pointer text-xs"
          >
            ×
          </button>
        )}
      </div>

      {/* Right Icons Section */}
      <div className="flex items-center gap-4">
        {/* Theme indicator/toggle button */}
        <button className="p-1.5 hover:bg-slate-100 rounded-full text-slate-650 transition cursor-pointer" title="Toggle theme">
          <Contrast className="h-4.5 w-4.5" />
        </button>

        {/* Notifications bell */}
        <div className="relative">
          <button className="p-1.5 hover:bg-slate-100 rounded-full text-slate-650 transition cursor-pointer" title="Notifications">
            <Bell className="h-4.5 w-4.5" />
          </button>
          <span className="absolute top-1 right-1 h-2 w-2 rounded-full bg-red-500 border border-white" />
        </div>

        {/* User initials avatar (e.g. Purple circle with 'A') */}
        <div className="h-7 w-7 rounded-full bg-[#6366f1] flex items-center justify-center text-white text-xs font-bold shadow-sm cursor-pointer border border-[#6366f1]/20">
          A
        </div>
      </div>
    </div>
  );
}
