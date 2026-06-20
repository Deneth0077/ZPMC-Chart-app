'use client';

import React, { useState } from 'react';
import { useOrgStore } from '@/store/useOrgStore';
import {
  LayoutDashboard,
  Network,
  GitBranch,
  Users,
  BarChart3,
  Search,
  Filter,
  ChevronDown,
  Plus,
  FolderTree
} from 'lucide-react';
import TreeView from '@/components/sidebar/TreeView';
import AddNodeDialog from '../dialogs/AddNodeDialog';

const NAV_ITEMS = [
  { name: 'Dashboard', icon: LayoutDashboard, active: false },
  { name: 'Org Chart', icon: Network, active: true },
  { name: 'Departments', icon: GitBranch, active: false },
  { name: 'Employees', icon: Users, active: false },
  { name: 'Reports', icon: BarChart3, active: false }
];

export default function LeftSidebar() {
  const {
    rawNodes,
    searchQuery,
    setSearchQuery,
    filterDeptType,
    setFilterDeptType,
    setFilters
  } = useOrgStore();

  const [showFilters, setShowFilters] = useState(false);
  const [minEmp, setMinEmp] = useState<number | ''>('');
  const [maxEmp, setMaxEmp] = useState<number | ''>('');
  const [isAddDeptOpen, setIsAddDeptOpen] = useState(false);

  const handleApplyRange = () => {
    setFilters(minEmp === '' ? null : minEmp, maxEmp === '' ? null : maxEmp);
  };

  const handleClearRange = () => {
    setMinEmp('');
    setMaxEmp('');
    setFilters(null, null);
  };

  const DEPARTMENTS = ['All Departments', 'Executive', 'Engineering', 'HR & Administration', 'HSE', 'Finance'];

  return (
    <div className="w-64 h-full bg-white border-r border-slate-200 flex flex-col font-sans overflow-hidden text-slate-700 select-none shrink-0 z-20">
      
      {/* Brand space is handled in header, so we just use padding at the top of sidebar */}
      <div className="px-4 py-6 space-y-1">
        <span className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest px-3 mb-3">
          NAVIGATION
        </span>
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.name}
              className={`w-full flex items-center gap-3.5 px-4 py-2.5 rounded-xl text-xs font-bold transition cursor-pointer ${
                item.active
                  ? 'bg-[#6366f1] text-white shadow-sm shadow-[#6366f1]/10'
                  : 'text-slate-500 hover:text-slate-800 hover:bg-slate-50'
              }`}
            >
              <Icon className="h-4.5 w-4.5 shrink-0" />
              {item.name}
            </button>
          );
        })}
      </div>

      {/* Divider */}
      <div className="mx-4 border-t border-slate-100 my-1" />

      {/* Nested Search, Filters, and Hierarchy tree view browser */}
      <div className="flex-1 overflow-y-auto px-4 py-3 space-y-4">
        
        {/* Search */}
        <div>
          <div className="relative">
            <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-slate-400">
              <Search className="h-3.5 w-3.5" />
            </span>
            <input
              type="text"
              className="w-full pl-8.5 pr-6 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:border-[#6366f1] text-slate-800 placeholder-slate-450 transition"
              placeholder="Search nodes..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery('')}
                className="absolute inset-y-0 right-0 pr-2.5 flex items-center text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                ×
              </button>
            )}
          </div>

          <button
            onClick={() => setShowFilters(!showFilters)}
            className="w-full mt-2 px-2.5 py-1.5 bg-slate-50 border border-slate-200 hover:border-slate-300 rounded-xl text-[10px] font-bold text-slate-500 hover:text-slate-700 flex items-center justify-between cursor-pointer transition"
          >
            <span className="flex items-center gap-1.5">
              <Filter className="h-3 w-3 text-[#6366f1]" />
              Filter Options
            </span>
            <ChevronDown className={`h-3 w-3 transition-transform ${showFilters ? 'transform rotate-180' : ''}`} />
          </button>

          {showFilters && (
            <div className="mt-2.5 p-3 bg-slate-50 border border-slate-200 rounded-xl space-y-3 animate-in slide-in-from-top-1 duration-150">
              <div>
                <label className="block text-[9px] font-bold text-slate-450 uppercase mb-1">Division</label>
                <select
                  className="w-full bg-white border border-slate-200 rounded px-2 py-1.5 text-[11px] focus:outline-none text-slate-750 cursor-pointer"
                  value={filterDeptType || 'All Departments'}
                  onChange={(e) => setFilterDeptType(e.target.value === 'All Departments' ? '' : e.target.value)}
                >
                  {DEPARTMENTS.map((d) => (
                    <option key={d} value={d}>{d}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[9px] font-bold text-slate-450 uppercase mb-1">Headcount Range</label>
                <div className="flex items-center gap-1.5">
                  <input
                    type="number"
                    placeholder="Min"
                    className="w-full bg-white border border-slate-200 rounded px-1.5 py-1 text-[11px] focus:outline-none text-center"
                    value={minEmp}
                    onChange={(e) => setMinEmp(e.target.value === '' ? '' : Number(e.target.value))}
                  />
                  <span className="text-slate-350">-</span>
                  <input
                    type="number"
                    placeholder="Max"
                    className="w-full bg-white border border-slate-200 rounded px-1.5 py-1 text-[11px] focus:outline-none text-center"
                    value={maxEmp}
                    onChange={(e) => setMaxEmp(e.target.value === '' ? '' : Number(e.target.value))}
                  />
                </div>
                <div className="flex gap-2 mt-2">
                  <button
                    onClick={handleApplyRange}
                    className="w-full py-1 bg-[#6366f1] text-white text-[10px] font-bold rounded-lg cursor-pointer transition hover:bg-[#5254de]"
                  >
                    Apply
                  </button>
                  <button
                    onClick={handleClearRange}
                    className="w-full py-1 bg-slate-200 text-slate-650 text-[10px] font-bold rounded-lg cursor-pointer transition hover:bg-slate-250"
                  >
                    Clear
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Tree View */}
        <div className="space-y-2">
          <span className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest px-1 flex items-center gap-1.5">
            <FolderTree className="h-3.5 w-3.5 text-[#6366f1]" />
            TREE NAVIGATOR
          </span>
          <div className="bg-slate-50/50 p-2.5 rounded-xl border border-slate-100">
            <TreeView />
          </div>
        </div>

      </div>

      {/* Bottom add department shortcut */}
      <div className="p-4 bg-white border-t border-slate-100 shrink-0">
        <button
          onClick={() => setIsAddDeptOpen(true)}
          className="w-full py-2 bg-white hover:bg-slate-50 border border-[#6366f1]/30 rounded-xl text-xs font-bold text-[#6366f1] transition flex items-center justify-center gap-1.5 shadow-xs cursor-pointer"
        >
          <Plus className="h-4 w-4" />
          New Department
        </button>
      </div>

      <AddNodeDialog isOpen={isAddDeptOpen} onClose={() => setIsAddDeptOpen(false)} />
    </div>
  );
}
