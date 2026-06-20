'use client';

import React, { useState, useEffect } from 'react';
import dynamic from 'next/dynamic';
import { useOrgStore } from '@/store/useOrgStore';
import DashboardHeader from './DashboardHeader';
import LeftSidebar from '../sidebar/LeftSidebar';
import OrgChart from '../chart/OrgChart';
import NodeDetailsPanel from '../nodes/NodeDetailsPanel';
import ActivityLog from './ActivityLog';
import AddNodeDialog from '../dialogs/AddNodeDialog';
import { 
  Loader2, 
  ChevronDown, 
  Download, 
  Edit3, 
  Undo2, 
  Redo2, 
  Grid3X3,
  Network,
  Maximize2,
  Minimize2,
  RefreshCw,
  Plus,
  FileText,
  Image as ImageIcon,
  Layers,
  FolderOutput
} from 'lucide-react';
import { exportToPng, exportToSvg, exportToPdf, exportToJson } from '@/utils/export';

const OrgChart3D = dynamic(() => import('../chart/OrgChart3D'), {
  ssr: false,
  loading: () => (
    <div className="w-full h-full flex items-center justify-center bg-slate-50/50 dark:bg-slate-950/50">
      <div className="flex flex-col items-center gap-2">
        <Loader2 className="h-8 w-8 text-[#6366f1] animate-spin" />
        <span className="text-xs text-slate-505 font-medium">Loading 3D Visualizer...</span>
      </div>
    </div>
  )
});

export default function DashboardLayout() {
  const { 
    fetchData, 
    isLoading, 
    rawNodes,
    companyName,
    role,
    undo,
    redo,
    undoStack,
    redoStack,
    expandAll,
    collapseAll,
    layoutDirection,
    setLayoutDirection,
    resetSeed,
    viewMode,
    setViewMode
  } = useOrgStore();

  const [isLogOpen, setIsLogOpen] = useState(false);
  const [isExportOpen, setIsExportOpen] = useState(false);
  const [isEditLayoutOpen, setIsEditLayoutOpen] = useState(false);
  const [isAddNodeOpen, setIsAddNodeOpen] = useState(false);

  // Fetch initial organization settings and nodes directly on load
  useEffect(() => {
    fetchData();
  }, [fetchData]);

  // Calculate Org Levels cycle-proof depth calculation
  const calculateMaxDepth = () => {
    if (rawNodes.length === 0) return 0;
    const nodeMap = new Map<string, string | undefined>();
    rawNodes.forEach(n => nodeMap.set(n.id, n.parentId));

    let maxDepth = 0;
    rawNodes.forEach(n => {
      let currentDepth = 1;
      let currentParent = n.parentId;
      const visited = new Set<string>([n.id]);
      while (currentParent && nodeMap.has(currentParent) && !visited.has(currentParent)) {
        visited.add(currentParent);
        currentDepth++;
        currentParent = nodeMap.get(currentParent);
      }
      maxDepth = Math.max(maxDepth, currentDepth);
    });
    return maxDepth;
  };

  // Derive dynamic dashboard stats
  const totalDepartments = new Set(
    rawNodes
      .map(n => n.departmentType)
      .filter((type): type is string => typeof type === 'string' && type.trim() !== '')
  ).size;
  const totalEmployees = rawNodes.reduce((acc, n) => acc + (n.employeeCount || 0), 0);
  const activeTeams = rawNodes.filter(n => n.styleVariant === 'team-header').length;
  const orgLevels = calculateMaxDepth();

  const handleSeedDatabase = async () => {
    try {
      const res = await fetch('/api/seed');
      const data = await res.json();
      if (data.success) {
        await fetchData();
      }
    } catch (err) {
      console.error(err);
    }
  };

  const isReadOnly = role === 'Viewer';

  return (
    <div className="h-screen w-screen flex flex-col overflow-hidden relative bg-[var(--background)] text-[var(--foreground)] font-sans transition-colors duration-300">
      
      {/* Header bar controls */}
      <DashboardHeader onToggleLog={() => setIsLogOpen(!isLogOpen)} />

      {/* Main dashboard space */}
      <div className="flex-1 flex overflow-hidden">
        
        {/* Left Side Tree Navigation & Filters */}
        <LeftSidebar />

        {/* Center Canvas workspace with Top Row Breadcrumbs, Title, Stats, and Toolbar */}
        <div className="flex-1 h-full flex flex-col overflow-hidden relative">
          
          {/* Top Panel containing Title, Stats Cards and Toolbar */}
          <div className="p-6 pb-2 bg-[var(--background)] border-b border-slate-200/50 dark:border-slate-800/50 flex flex-col gap-4 shrink-0 select-none transition-colors duration-300">
            
            {/* Row 1: Breadcrumbs & Title & Actions */}
            <div className="flex justify-between items-start">
              <div>
                <div className="text-[11px] text-slate-400 font-bold tracking-wide flex items-center gap-1 mb-1.5 uppercase">
                  <span>Dashboard</span>
                  <span className="text-slate-300 font-normal">›</span>
                  <span className="text-slate-500 font-extrabold">Org Chart</span>
                </div>
                <h2 className="text-2xl font-black text-slate-800 tracking-tight leading-none">
                  Organization Chart
                </h2>
              </div>

              {/* Action Buttons: Export & Edit Layout */}
              <div className="flex items-center gap-2.5 relative">
                
                {/* Export Dropdown */}
                <div className="relative">
                  <button
                    onClick={() => setIsExportOpen(!isExportOpen)}
                    className="px-4 py-2 bg-white hover:bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-600 hover:text-slate-800 transition flex items-center gap-1.5 shadow-sm cursor-pointer"
                  >
                    <Download className="h-3.5 w-3.5 text-slate-500" />
                    Export
                    <ChevronDown className="h-3.5 w-3.5 text-slate-400" />
                  </button>

                  {isExportOpen && (
                    <div
                      className="absolute right-0 mt-2 w-48 bg-white rounded-xl shadow-xl border border-slate-200 p-1.5 text-xs text-slate-600 z-50 animate-in fade-in slide-in-from-top-2 duration-150"
                      onMouseLeave={() => setIsExportOpen(false)}
                    >
                      <button
                        onClick={async () => {
                          await exportToPdf('.react-flow', `${companyName}-org-chart.pdf`);
                          setIsExportOpen(false);
                        }}
                        className="w-full text-left px-3 py-2 hover:bg-slate-50 rounded-lg flex items-center gap-2.5 transition cursor-pointer"
                      >
                        <FileText className="h-4 w-4 text-red-500" />
                        Download PDF
                      </button>
                      <button
                        onClick={async () => {
                          await exportToPng('.react-flow', `${companyName}-org-chart.png`);
                          setIsExportOpen(false);
                        }}
                        className="w-full text-left px-3 py-2 hover:bg-slate-50 rounded-lg flex items-center gap-2.5 transition cursor-pointer"
                      >
                        <ImageIcon className="h-4 w-4 text-blue-500" />
                        Download PNG
                      </button>
                      <button
                        onClick={async () => {
                          await exportToSvg('.react-flow', `${companyName}-org-chart.svg`);
                          setIsExportOpen(false);
                        }}
                        className="w-full text-left px-3 py-2 hover:bg-slate-50 rounded-lg flex items-center gap-2.5 transition cursor-pointer"
                      >
                        <Layers className="h-4 w-4 text-emerald-500" />
                        Download SVG
                      </button>
                      <button
                        onClick={() => {
                          exportToJson(rawNodes, `${companyName}-structure.json`);
                          setIsExportOpen(false);
                        }}
                        className="w-full text-left px-3 py-2 hover:bg-slate-50 rounded-lg flex items-center gap-2.5 transition cursor-pointer border-t border-slate-100 mt-1 pt-2"
                      >
                        <FolderOutput className="h-4 w-4 text-amber-500" />
                        Download JSON
                      </button>
                    </div>
                  )}
                </div>

                {/* 2D / 3D View Switcher */}
                <div className="flex bg-slate-100 dark:bg-slate-800 p-0.5 rounded-xl border border-slate-200 dark:border-slate-700 shadow-2xs">
                  <button
                    onClick={() => setViewMode('2D')}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold transition flex items-center gap-1 cursor-pointer ${
                      viewMode === '2D'
                        ? 'bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 shadow-2xs'
                        : 'text-slate-500 hover:text-slate-800'
                    }`}
                  >
                    2D
                  </button>
                  <button
                    onClick={() => setViewMode('3D')}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold transition flex items-center gap-1 cursor-pointer ${
                      viewMode === '3D'
                        ? 'bg-white dark:bg-slate-900 text-[#6366f1] shadow-2xs'
                        : 'text-slate-500 hover:text-slate-800'
                    }`}
                  >
                    3D
                  </button>
                </div>

                {/* Edit Layout Toggle */}
                <button
                  onClick={() => setIsEditLayoutOpen(!isEditLayoutOpen)}
                  className={`px-4 py-2 rounded-xl text-xs font-bold transition flex items-center gap-1.5 shadow-sm cursor-pointer ${
                    isEditLayoutOpen
                      ? 'bg-[#6366f1] text-white'
                      : 'bg-[#6366f1]/10 text-[#6366f1] hover:bg-[#6366f1]/20'
                  }`}
                >
                  <Edit3 className="h-3.5 w-3.5" />
                  Edit Layout
                </button>
              </div>
            </div>

            {/* Row 2: Statistics Cards Row */}
            <div className="grid grid-cols-4 gap-4">
              
              {/* Stat 1: Total Departments */}
              <div className="bg-white p-4.5 rounded-2xl border border-slate-200/60 shadow-xs relative overflow-hidden flex flex-col justify-center min-h-[72px]">
                <span className="text-[10px] text-slate-400 font-extrabold uppercase tracking-wide">
                  Total Departments
                </span>
                <span className="text-2xl font-black text-slate-800 mt-1 leading-none">
                  {totalDepartments}
                </span>
                <div className="absolute -right-2 -bottom-2 h-10 w-10 rounded-full bg-teal-500/5" />
              </div>

              {/* Stat 2: Total Employees */}
              <div className="bg-white p-4.5 rounded-2xl border border-slate-200/60 shadow-xs relative overflow-hidden flex flex-col justify-center min-h-[72px]">
                <span className="text-[10px] text-slate-400 font-extrabold uppercase tracking-wide">
                  Total Employees
                </span>
                <span className="text-2xl font-black text-slate-800 mt-1 leading-none">
                  {totalEmployees}
                </span>
                <div className="absolute -right-2 -bottom-2 h-10 w-10 rounded-full bg-indigo-500/5" />
              </div>

              {/* Stat 3: Active Teams */}
              <div className="bg-white p-4.5 rounded-2xl border border-slate-200/60 shadow-xs relative overflow-hidden flex flex-col justify-center min-h-[72px]">
                <span className="text-[10px] text-slate-400 font-extrabold uppercase tracking-wide">
                  Active Teams
                </span>
                <span className="text-2xl font-black text-slate-800 mt-1 leading-none">
                  {activeTeams}
                </span>
                <div className="absolute -right-2 -bottom-2 h-10 w-10 rounded-full bg-orange-500/5" />
              </div>

              {/* Stat 4: Org Levels */}
              <div className="bg-white p-4.5 rounded-2xl border border-slate-200/60 shadow-xs relative overflow-hidden flex flex-col justify-center min-h-[72px]">
                <span className="text-[10px] text-slate-400 font-extrabold uppercase tracking-wide">
                  Org Levels
                </span>
                <span className="text-2xl font-black text-slate-800 mt-1 leading-none">
                  {orgLevels}
                </span>
                <div className="absolute -right-2 -bottom-2 h-10 w-10 rounded-full bg-blue-500/5" />
              </div>

            </div>

            {/* Layout Controls Sub-Toolbar (Toggled by Edit Layout button) */}
            {isEditLayoutOpen && (
              <div className="p-2.5 bg-slate-100/60 border border-slate-200/60 rounded-xl flex items-center justify-between animate-in slide-in-from-top-2 duration-200">
                <div className="flex items-center gap-2">
                  <span className="text-[10px] font-extrabold text-slate-400 uppercase tracking-wider px-1">
                    Direction:
                  </span>
                  <div className="flex items-center bg-white border border-slate-200 rounded-lg p-0.5 shadow-2xs">
                    <button
                      onClick={() => setLayoutDirection('TB')}
                      className={`px-3 py-1 rounded-md text-[10px] font-bold transition cursor-pointer ${
                        layoutDirection === 'TB' ? 'bg-[#6366f1] text-white shadow-2xs' : 'text-slate-500 hover:text-slate-800'
                      }`}
                    >
                      Vertical
                    </button>
                    <button
                      onClick={() => setLayoutDirection('LR')}
                      className={`px-3 py-1 rounded-md text-[10px] font-bold transition cursor-pointer ${
                        layoutDirection === 'LR' ? 'bg-[#6366f1] text-white shadow-2xs' : 'text-slate-500 hover:text-slate-800'
                      }`}
                    >
                      Horizontal
                    </button>
                  </div>

                  <span className="h-4 w-px bg-slate-200 mx-2" />

                  <span className="text-[10px] font-extrabold text-slate-400 uppercase tracking-wider px-1">
                    Branches:
                  </span>
                  <div className="flex gap-1.5">
                    <button
                      onClick={expandAll}
                      className="px-2.5 py-1 bg-white hover:bg-slate-50 border border-slate-200 rounded-lg text-[10px] font-bold text-slate-650 hover:text-slate-850 shadow-2xs cursor-pointer transition"
                    >
                      Expand All
                    </button>
                    <button
                      onClick={collapseAll}
                      className="px-2.5 py-1 bg-white hover:bg-slate-50 border border-slate-200 rounded-lg text-[10px] font-bold text-slate-650 hover:text-slate-850 shadow-2xs cursor-pointer transition"
                    >
                      Collapse All
                    </button>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  {/* Undo/Redo */}
                  {!isReadOnly && (
                    <div className="flex items-center bg-white border border-slate-200 rounded-lg p-0.5 shadow-2xs">
                      <button
                        onClick={undo}
                        disabled={undoStack.length === 0}
                        className="p-1 hover:bg-slate-50 rounded-md text-slate-450 hover:text-slate-800 transition disabled:opacity-20 cursor-pointer"
                        title="Undo"
                      >
                        <Undo2 className="h-3.5 w-3.5" />
                      </button>
                      <button
                        onClick={redo}
                        disabled={redoStack.length === 0}
                        className="p-1 hover:bg-slate-50 rounded-md text-slate-450 hover:text-slate-800 transition disabled:opacity-20 cursor-pointer"
                        title="Redo"
                      >
                        <Redo2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  )}

                  {!isReadOnly && (
                    <>
                      <button
                        onClick={resetSeed}
                        className="px-3 py-1 bg-amber-500 hover:bg-amber-600 rounded-lg text-[10px] font-bold text-white transition flex items-center gap-1 cursor-pointer shadow-2xs"
                        title="Reset structure"
                      >
                        <RefreshCw className="h-3 w-3" />
                        Reset Default
                      </button>
                      <button
                        onClick={() => setIsAddNodeOpen(true)}
                        className="px-3 py-1 bg-[#6366f1] hover:bg-[#5254de] rounded-lg text-[10px] font-bold text-white transition flex items-center gap-1 cursor-pointer shadow-2xs"
                      >
                        <Plus className="h-3 w-3" />
                        New Node
                      </button>
                    </>
                  )}
                </div>
              </div>
            )}

          </div>

          {/* Canvas area wrapper */}
          <div className="flex-1 bg-slate-50/50 relative overflow-hidden">



            {/* Empty state overlay with quick Seed database action */}
            {rawNodes.length === 0 && !isLoading && (
              <div className="absolute inset-0 z-20 flex items-center justify-center bg-[#f8fafc]/90 backdrop-blur-xs font-sans">
                <div className="max-w-md p-8 bg-white border border-slate-250/50 shadow-xl rounded-2xl text-center space-y-4">
                  <div className="text-2xl font-black text-slate-800">
                    ZPMC Lanka Chart System
                  </div>
                  <p className="text-xs text-slate-500 leading-relaxed">
                    The organizational database is empty. Seed the corporate hierarchy to inspect Directors, General Managers, and departments.
                  </p>
                  <button
                    onClick={handleSeedDatabase}
                    className="px-5 py-2.5 bg-[#6366f1] hover:bg-[#5254de] text-white rounded-xl text-xs font-bold tracking-wide transition cursor-pointer shadow-md shadow-[#6366f1]/25"
                  >
                    Seed Corporate Database
                  </button>
                </div>
              </div>
            )}

            {/* Loader Overlay */}
            {isLoading && (
              <div className="absolute top-4 right-4 z-40 bg-white border border-slate-200 rounded-lg py-1.5 px-3 flex items-center gap-2 text-[10px] text-slate-500 shadow-sm">
                <Loader2 className="h-3 w-3 text-[#6366f1] animate-spin" />
                <span>Syncing database...</span>
              </div>
            )}

            {viewMode === '3D' ? (
              <OrgChart3D />
            ) : (
              <OrgChart />
            )}
          </div>

        </div>

        {/* Dynamic slide panels */}
        <div className="flex shrink-0 h-full">
          {/* Right side editable parameters panel */}
          <NodeDetailsPanel />

          {/* Activity Log system drawer */}
          <ActivityLog isOpen={isLogOpen} onClose={() => setIsLogOpen(false)} />
        </div>

      </div>

      {/* Dialog mount */}
      <AddNodeDialog isOpen={isAddNodeOpen} onClose={() => setIsAddNodeOpen(false)} />
    </div>
  );
}
