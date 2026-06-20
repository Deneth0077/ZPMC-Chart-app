'use client';

import React from 'react';
import { Handle, Position } from '@xyflow/react';
import { useOrgStore } from '@/store/useOrgStore';
import { 
  ChevronDown, 
  ChevronUp, 
  Plus, 
  User, 
  Users, 
  UserCircle,
  Briefcase, 
  Wrench, 
  ShieldAlert, 
  Coins, 
  Network,
  Settings,
  Shield,
  DollarSign,
  Building2,
  Zap,
  Truck,
  Clock
} from 'lucide-react';

export default function CustomNode({ id, data }: any) {
  const {
    rawNodes,
    toggleCollapse,
    setSelectedNodeId,
    selectedNodeId,
    role,
    searchQuery,
    filterDeptType,
    filterEmployeeMin,
    filterEmployeeMax
  } = useOrgStore();

  const isSelected = selectedNodeId === id;
  const isReadOnly = role === 'Viewer';

  // Evaluate if this node matches active search & filters
  const matchesSearch = () => {
    if (!searchQuery) return true;
    const q = searchQuery.toLowerCase();
    return (
      data.title?.toLowerCase().includes(q) ||
      data.manager?.toLowerCase().includes(q) ||
      data.departmentType?.toLowerCase().includes(q)
    );
  };

  const matchesDept = () => {
    if (!filterDeptType) return true;
    return data.departmentType === filterDeptType;
  };

  const matchesEmployeeRange = () => {
    const count = data.employeeCount || 0;
    if (filterEmployeeMin !== null && count < filterEmployeeMin) return false;
    if (filterEmployeeMax !== null && count > filterEmployeeMax) return false;
    return true;
  };

  // Determine dimming state
  const isSearchActive = !!searchQuery || !!filterDeptType || filterEmployeeMin !== null || filterEmployeeMax !== null;
  const isMatched = matchesSearch() && matchesDept() && matchesEmployeeRange();
  const dimClass = isSearchActive && !isMatched ? 'opacity-20 blur-[0.5px] scale-95' : 'opacity-100';

  const getIcon = (iconName?: string) => {
    switch (iconName) {
      case 'Users': return Users;
      case 'User': return User;
      case 'UserCircle': return UserCircle;
      case 'Settings': return Settings;
      case 'Shield': return Shield;
      case 'DollarSign': return DollarSign;
      case 'Building2': return Building2;
      case 'Zap': return Zap;
      case 'Wrench': return Wrench;
      case 'Truck': return Truck;
      case 'Clock': return Clock;
      case 'Briefcase': return Briefcase;
      case 'ShieldAlert': return ShieldAlert;
      case 'Coins': return Coins;
      default: return Network;
    }
  };

  const NodeIcon = getIcon(data.icon);
  const color = data.color || '#6366f1';
  const variant = data.styleVariant || 'sub-unit';

  let nodeStyle = '';
  let content = null;
  let customStyle: React.CSSProperties | undefined = undefined;

  switch (variant) {
    case 'executive':
      // Directors, GM, DGM: Solid Navy Blue Rounded Cards
      nodeStyle = `bg-[#1c3d70] border border-[#17335e] shadow-md text-white w-[260px] h-[75px] rounded-xl flex items-center px-4 transition-all duration-300`;
      content = (
        <div className="flex items-center gap-3 w-full">
          {/* Left white circle enclosing white icon */}
          <div className="h-10 w-10 rounded-full bg-white/10 flex items-center justify-center border border-white/20 shrink-0">
            <NodeIcon className="h-5 w-5 text-white" />
          </div>
          {/* Text */}
          <div className="flex-grow min-w-0 text-left">
            <div className="font-extrabold text-[14.5px] leading-tight text-white truncate">
              {data.title}
            </div>
            {data.manager && (
              <div className="text-[10.5px] text-slate-350 font-bold mt-0.5 truncate leading-none">
                {data.manager}
              </div>
            )}
          </div>
        </div>
      );
      break;

    case 'department':
      // HCD - Engineering, HCD - HR, HCD - HSE, HCD - Finance: Colored Border Cards
      nodeStyle = `bg-white border-2 shadow-sm w-[260px] h-[75px] rounded-xl flex items-center px-4 transition-all duration-300`;
      customStyle = { borderColor: color };
      content = (
        <div className="flex items-center gap-3 w-full text-left" style={{ borderColor: color }}>
          {/* Left colored circle with white icon */}
          <div 
            style={{ backgroundColor: color }}
            className="h-10 w-10 rounded-full flex items-center justify-center shrink-0 shadow-sm"
          >
            <NodeIcon className="h-5 w-5 text-white" />
          </div>
          {/* Text */}
          <div className="flex-grow min-w-0">
            <div style={{ color }} className="font-black text-[13.5px] leading-tight truncate">
              {data.title}
            </div>
            {data.manager && (
              <div className="text-[10px] text-slate-450 font-bold mt-0.5 truncate leading-none">
                {data.manager}
              </div>
            )}
          </div>
        </div>
      );
      break;

    case 'sub-unit':
      // HPC-SE, Safety Officer, Assistant Manager: Simple Colored Border Cards
      nodeStyle = `bg-white border shadow-2xs w-[260px] h-[75px] rounded-xl flex items-center justify-center px-4 text-center transition-all duration-300`;
      customStyle = { borderColor: color };
      content = (
        <div 
          style={{ borderColor: color }}
          className="w-full flex flex-col justify-center items-center"
        >
          <div style={{ color }} className="font-black text-[13.5px] leading-snug">
            {data.title}
          </div>
          {data.manager && (
            <div className="text-[9.5px] text-slate-400 font-extrabold mt-1 truncate max-w-full">
              {data.manager}
            </div>
          )}
        </div>
      );
      break;

    case 'team-header':
      // Civil Dept, Electrical Dept, Mechanical Dept: Solid Header Blocks
      nodeStyle = `bg-white border border-slate-200 shadow-sm w-[240px] h-[54px] rounded-xl overflow-visible p-0 transition-all duration-300`;
      content = (
        <div className="flex flex-col w-full h-full justify-between select-none">
          <div
            style={{ backgroundColor: color }}
            className={`flex-1 px-3 py-1.5 text-white font-extrabold text-[12.5px] text-center flex items-center justify-center gap-1.5 ${
              data.manager ? 'rounded-t-[11px]' : 'rounded-[11px]'
            }`}
          >
            <NodeIcon className="h-4 w-4 shrink-0 text-white" />
            <span className="truncate">{data.title}</span>
          </div>
          {data.manager && (
            <div className="h-5 px-3 flex items-center justify-center text-[9px] font-black text-slate-500 bg-slate-50/50 border-t border-slate-100 rounded-b-[11px]">
              {data.manager}
            </div>
          )}
        </div>
      );
      break;

    case 'stacked-item': {
      // Find parent/child stacked items to determine dashed border styles
      const parentNode = rawNodes.find((n: any) => n.id === data.parentId);
      const isParentStacked = parentNode?.styleVariant === 'stacked-item';
      const hasStackedChildren = rawNodes.some((n: any) => n.parentId === id && n.styleVariant === 'stacked-item');

      let borderClass = 'border-2 border-dashed rounded-xl';
      let borderStyle: React.CSSProperties = { borderColor: `${color}b0`, backgroundColor: `${color}06` };

      if (isParentStacked && hasStackedChildren) {
        // Middle item
        borderClass = 'border-x-2 border-dashed rounded-none';
        borderStyle = { borderColor: `${color}b0`, borderTopWidth: 0, borderBottomWidth: 0, backgroundColor: `${color}06` };
      } else if (!isParentStacked && hasStackedChildren) {
        // First item
        borderClass = 'border-t-2 border-x-2 border-dashed rounded-t-xl rounded-b-none';
        borderStyle = { borderColor: `${color}b0`, borderBottomWidth: 0, backgroundColor: `${color}06` };
      } else if (isParentStacked && !hasStackedChildren) {
        // Last item
        borderClass = 'border-b-2 border-x-2 border-dashed rounded-b-xl rounded-t-none';
        borderStyle = { borderColor: `${color}b0`, borderTopWidth: 0, backgroundColor: `${color}06` };
      }

      nodeStyle = `w-[200px] h-[52px] flex items-center justify-center p-1.5 transition-all duration-300 ${borderClass}`;
      customStyle = borderStyle;

      content = (
        <div 
          className="w-full h-full bg-white dark:bg-slate-900 border border-slate-200/60 dark:border-slate-800 rounded-lg shadow-2xs hover:shadow-xs flex flex-col justify-center items-center px-2 select-none animate-in fade-in duration-200"
        >
          <div className="font-extrabold text-[11px] text-slate-800 dark:text-slate-100 leading-tight text-center truncate max-w-full">
            {data.title}
          </div>
          {data.manager && (
            <div className="text-[8.5px] text-slate-450 dark:text-slate-400 font-semibold mt-0.5 truncate max-w-full">
              {data.manager}
            </div>
          )}
        </div>
      );
      break;
    }
    case 'logo':
      nodeStyle = `bg-transparent border-none w-[160px] h-[48px] flex items-center justify-center p-0`;
      content = (
        <div className="flex items-center bg-white border border-slate-200/80 rounded-2xl px-5 py-2 shadow-md select-none pointer-events-none">
          <svg className="h-7.5 w-auto" viewBox="0 0 160 36" fill="none" xmlns="http://www.w3.org/2000/svg">
            {/* Globe grid lines behind the ZPMC pill */}
            <path d="M 10 18 C 10 8, 90 8, 90 18 C 90 28, 10 28, 10 18 Z" stroke="#1c3d70" strokeWidth="1.2" fill="white" />
            <path d="M 12 13 C 30 9, 70 9, 88 13" stroke="#1c3d70" strokeWidth="0.8" fill="none" />
            <path d="M 12 23 C 30 27, 70 27, 88 23" stroke="#1c3d70" strokeWidth="0.8" fill="none" />
            <path d="M 30 9 C 40 13, 40 23, 30 27" stroke="#1c3d70" strokeWidth="0.8" fill="none" />
            <path d="M 70 9 C 60 13, 60 23, 70 27" stroke="#1c3d70" strokeWidth="0.8" fill="none" />
            <path d="M 50 8 V 28" stroke="#1c3d70" strokeWidth="0.8" fill="none" />
            
            {/* Central ZPMC pill */}
            <rect x="22" y="11" width="56" height="14" rx="7" fill="#1c3d70" />
            <text x="50" y="22" fill="white" fontFamily="system-ui, sans-serif" fontWeight="900" fontSize="9" fontStyle="italic" textAnchor="middle">ZPMC</text>
            
            {/* LANKA Text */}
            <text x="100" y="24" fill="#1c3d70" fontFamily="system-ui, sans-serif" fontWeight="800" fontSize="15" letterSpacing="1">LANKA</text>
          </svg>
        </div>
      );
      break;
  }

  // If it's a logo node, return a plain wrapper without handles or overlay trigger buttons
  if (variant === 'logo') {
    return (
      <div className={`relative select-none pointer-events-none ${nodeStyle}`}>
        {content}
      </div>
    );
  }

  return (
    <div
      onClick={() => setSelectedNodeId(id)}
      onDoubleClick={(e) => {
        e.stopPropagation();
        if (data.hasChildren) {
          toggleCollapse(id);
        }
      }}
      className={`relative cursor-pointer transition-all duration-300 select-none ${nodeStyle} ${
        isSelected 
          ? 'ring-2.5 ring-[#6366f1] scale-102 shadow-md border-transparent' 
          : 'hover:shadow-sm hover:scale-101'
      } ${dimClass}`}
      style={customStyle}
      title="Click to edit, Double-click to expand/collapse branch"
    >
      {/* Node input handle (Top center) */}
      <Handle
        type="target"
        position={Position.Top}
        style={{ backgroundColor: color }}
        className="!w-2.5 !h-2.5 !border-white !border-2"
      />

      {/* Drag handle block */}
      <div className="node-drag-handle absolute inset-x-0 top-0 h-5.5 cursor-grab active:cursor-grabbing" title="Drag to reorder" />

      {/* Dynamic Content */}
      {content}

      {/* Node output handle (Bottom center) */}
      <Handle
        type="source"
        position={Position.Bottom}
        style={{ backgroundColor: color }}
        className={`!w-2.5 !h-2.5 !border-white !border-2 ${data.hasChildren ? '!opacity-0' : ''}`}
      />

      {/* Expand/Collapse Trigger under card */}
      {data.hasChildren && (
        <button
          onClick={(e) => {
            e.stopPropagation();
            toggleCollapse(id);
          }}
          className="absolute -bottom-3 left-1/2 -translate-x-1/2 h-6 w-6 rounded-full bg-white border border-slate-200 hover:border-slate-300 text-slate-450 hover:text-slate-700 flex items-center justify-center transition shadow-xs cursor-pointer z-10 hover:scale-110"
        >
          {data.isCollapsed ? (
            <ChevronDown className="h-3.5 w-3.5" />
          ) : (
            <ChevronUp className="h-3.5 w-3.5" />
          )}
        </button>
      )}

      {/* Quick Add Child button (Visible on hover) */}
      {!isReadOnly && (
        <button
          onClick={(e) => {
            e.stopPropagation();
            setSelectedNodeId(id);
            const addButton = document.querySelector('[class*="Add Reporting Child"]') as HTMLButtonElement;
            if (addButton) {
              addButton.click();
            }
          }}
          className="absolute -top-1.5 -right-1.5 h-6 w-6 rounded-full bg-[#6366f1] hover:bg-[#5254de] border border-white text-white flex items-center justify-center opacity-0 hover:opacity-100 transition shadow-xs cursor-pointer z-10"
          title="Quick add child"
        >
          <Plus className="h-4 w-4" />
        </button>
      )}
    </div>
  );
}
