'use client';

import React, { useState, useEffect } from 'react';
import { useOrgStore } from '@/store/useOrgStore';
import { OrgNode } from '@/types';
import {
  X,
  User,
  Users,
  Briefcase,
  Wrench,
  ShieldAlert,
  Coins,
  Network,
  Trash2,
  Copy,
  Plus,
  Info,
  Layers,
  Palette,
  LayoutGrid
} from 'lucide-react';
import AddNodeDialog from '../dialogs/AddNodeDialog';
import ThreeModelViewer from './ThreeModelViewer';

const DEPARTMENTS = ['Executive', 'Engineering', 'HR & Administration', 'HSE', 'Finance'];

// Visual color circles matching the mockup bubbles
const COLORS = [
  '#0d9488', // Teal
  '#7c3aed', // Purple
  '#ea580c', // Orange
  '#2563eb', // Blue
  '#ca8a04', // Yellow
  '#db2777'  // Pink
];

const ICONS = [
  { name: 'User', icon: User },
  { name: 'Network', icon: Network },
  { name: 'Briefcase', icon: Briefcase },
  { name: 'Wrench', icon: Wrench },
  { name: 'ShieldAlert', icon: ShieldAlert },
  { name: 'Coins', icon: Coins }
];

export default function NodeDetailsPanel() {
  const {
    rawNodes,
    selectedNodeId,
    setSelectedNodeId,
    updateNode,
    deleteNode,
    addNode,
    role
  } = useOrgStore();

  const [node, setNode] = useState<OrgNode | null>(null);
  
  // Form States
  const [title, setTitle] = useState('');
  const [manager, setManager] = useState('');
  const [employeeCount, setEmployeeCount] = useState(0);
  const [departmentType, setDepartmentType] = useState('Engineering');
  const [description, setDescription] = useState('');
  const [color, setColor] = useState('#2563eb');
  const [icon, setIcon] = useState('Network');
  const [styleVariant, setStyleVariant] = useState('sub-unit');

  const [isAddChildOpen, setIsAddChildOpen] = useState(false);

  // Sync state from store when selection changes
  useEffect(() => {
    if (selectedNodeId) {
      const activeNode = rawNodes.find(n => n.id === selectedNodeId);
      if (activeNode) {
        setNode(activeNode);
        setTitle(activeNode.title);
        setManager(activeNode.manager || '');
        setEmployeeCount(activeNode.employeeCount || 0);
        setDepartmentType(activeNode.departmentType || 'Engineering');
        setDescription(activeNode.description || '');
        setColor(activeNode.color || '#2563eb');
        setIcon(activeNode.icon || 'Network');
        setStyleVariant(activeNode.styleVariant || 'sub-unit');
      } else {
        setNode(null);
      }
    } else {
      setNode(null);
    }
  }, [selectedNodeId, rawNodes]);

  if (!node) {
    return (
      <div className="w-80 h-full bg-white border-l border-slate-200 flex flex-col justify-center items-center font-sans text-slate-400 p-6 text-xs text-center select-none shrink-0 z-20">
        <Layers className="h-9 w-9 text-slate-300 mb-3 animate-pulse" />
        Select an organizational node from the chart to view properties and customize styling.
      </div>
    );
  }

  const isReadOnly = role === 'Viewer';

  // Extract unique manager names from database to populate list
  const managersList = Array.from(new Set(rawNodes.map(n => n.manager).filter((m): m is string => typeof m === 'string' && m.trim() !== '')));

  const handleUpdate = async (field: string, value: any) => {
    if (isReadOnly) return;
    await updateNode(node.id, { [field]: value });
  };

  const handleDuplicate = async () => {
    if (isReadOnly) return;
    await addNode({
      title: `${node.title} (Copy)`,
      manager: node.manager,
      employeeCount: node.employeeCount,
      departmentType: node.departmentType,
      description: node.description,
      color: node.color,
      icon: node.icon,
      parentId: node.parentId,
      styleVariant: node.styleVariant
    });
  };

  const handleDelete = async () => {
    if (isReadOnly) return;
    if (confirm(`Are you sure you want to delete "${node.title}"? Direct sub-branches will be reparented.`)) {
      await deleteNode(node.id);
    }
  };

  return (
    <div className="w-80 h-full bg-white border-l border-slate-200 flex flex-col font-sans overflow-hidden text-slate-705 shrink-0 z-20">
      
      {/* Header */}
      <div className="p-4 border-b border-slate-100 flex items-center justify-between">
        <h3 className="font-black text-sm text-slate-800 tracking-tight">Properties</h3>
        <button
          onClick={() => setSelectedNodeId(null)}
          className="p-1.5 hover:bg-slate-50 rounded-lg text-slate-400 hover:text-slate-700 transition cursor-pointer"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {/* Main Content Form */}
      <div className="flex-1 overflow-y-auto p-4.5 space-y-5">
        
        {/* Info Box Notification Banner - Blue style matching mockup */}
        <div className="p-3 bg-blue-50/70 border border-blue-150 rounded-xl flex gap-3 text-xs text-slate-700">
          <div className="h-5.5 w-5.5 rounded-full bg-blue-500/10 flex items-center justify-center shrink-0 border border-blue-500/20 mt-0.5">
            <Info className="h-3.5 w-3.5 text-blue-600" />
          </div>
          <div>
            <div className="font-extrabold text-blue-900 text-[11.5px] leading-tight">Selected Node</div>
            <p className="mt-0.5 text-[10.5px] leading-normal text-blue-700">
              Editing <span className="font-bold">{title || 'Department'}</span> properties.
            </p>
          </div>
        </div>

        {/* 3D Model Visual Preview */}
        <ThreeModelViewer 
          departmentType={departmentType}
          title={title}
          color={color}
        />

        {/* GENERAL INFORMATION Section */}
        <div className="space-y-3.5">
          <span className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1.5">
            GENERAL INFORMATION
          </span>

          <div>
            <label className="block text-[10.5px] font-bold text-slate-500 mb-1">Department Name</label>
            <input
              type="text"
              disabled={isReadOnly}
              className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-800 focus:outline-none focus:bg-white focus:border-[#6366f1] disabled:opacity-50 transition font-medium"
              value={title}
              onChange={e => {
                setTitle(e.target.value);
                handleUpdate('title', e.target.value);
              }}
            />
          </div>

          <div>
            <label className="block text-[10.5px] font-bold text-slate-500 mb-1">Manager/Lead</label>
            <div className="space-y-1.5">
              <select
                disabled={isReadOnly}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-800 focus:outline-none focus:bg-white focus:border-[#6366f1] disabled:opacity-50 transition cursor-pointer font-medium"
                value={manager}
                onChange={e => {
                  setManager(e.target.value);
                  handleUpdate('manager', e.target.value);
                }}
              >
                <option value="">(No Manager / Lead)</option>
                {managersList.map(m => (
                  <option key={m} value={m}>{m}</option>
                ))}
                {manager && !managersList.includes(manager) && (
                  <option value={manager}>{manager}</option>
                )}
                <option value="NEW_CUSTOM">+ Write New Custom Lead...</option>
              </select>

              {/* Text fallback input for adding new custom manager */}
              {(manager === 'NEW_CUSTOM' || !managersList.includes(manager)) && (
                <input
                  type="text"
                  placeholder="Type Manager Name..."
                  disabled={isReadOnly}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-800 focus:outline-none focus:bg-white focus:border-[#6366f1] disabled:opacity-50 transition font-medium animate-in fade-in duration-200"
                  value={manager === 'NEW_CUSTOM' ? '' : manager}
                  onChange={e => {
                    setManager(e.target.value);
                    handleUpdate('manager', e.target.value);
                  }}
                />
              )}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3.5">
            <div>
              <label className="block text-[10.5px] font-bold text-slate-500 mb-1">Headcount</label>
              <input
                type="number"
                disabled={isReadOnly}
                min="0"
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-800 focus:outline-none focus:bg-white focus:border-[#6366f1] disabled:opacity-50 transition text-center font-bold"
                value={employeeCount}
                onChange={e => {
                  setEmployeeCount(Number(e.target.value));
                  handleUpdate('employeeCount', Number(e.target.value));
                }}
              />
            </div>

            <div>
              <label className="block text-[10.5px] font-bold text-slate-500 mb-1">Division</label>
              <select
                disabled={isReadOnly}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-800 focus:outline-none focus:bg-white focus:border-[#6366f1] disabled:opacity-50 transition cursor-pointer font-medium"
                value={departmentType}
                onChange={e => {
                  setDepartmentType(e.target.value);
                  handleUpdate('departmentType', e.target.value);
                }}
              >
                {DEPARTMENTS.map(d => (
                  <option key={d} value={d}>{d}</option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-[10.5px] font-bold text-slate-500 mb-1">Node Visual Layout Style</label>
            <select
              disabled={isReadOnly}
              className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-800 focus:outline-none focus:bg-white focus:border-[#6366f1] disabled:opacity-50 transition cursor-pointer font-medium"
              value={styleVariant}
              onChange={e => {
                setStyleVariant(e.target.value);
                handleUpdate('styleVariant', e.target.value);
              }}
            >
              <option value="executive">Executive Solid Card</option>
              <option value="department">Department Head Border</option>
              <option value="sub-unit">Standard Sub-unit Card</option>
              <option value="team-header">Solid Header block</option>
              <option value="stacked-item">Stacked Sub-item</option>
            </select>
          </div>

          <div>
            <label className="block text-[10.5px] font-bold text-slate-500 mb-1">Description / Notes</label>
            <textarea
              disabled={isReadOnly}
              rows={2}
              className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-800 focus:outline-none focus:bg-white focus:border-[#6366f1] disabled:opacity-50 transition resize-none font-medium"
              value={description}
              onChange={e => {
                setDescription(e.target.value);
                handleUpdate('description', e.target.value);
              }}
            />
          </div>
        </div>

        {/* APPEARANCE Section */}
        <div className="space-y-4 pt-4 border-t border-slate-100">
          <span className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">
            APPEARANCE
          </span>

          {/* Theme Color selector bubbles */}
          <div>
            <label className="block text-[10.5px] font-bold text-slate-500 mb-2">Theme Color</label>
            <div className="flex flex-wrap gap-3">
              {COLORS.map(c => (
                <button
                  key={c}
                  type="button"
                  style={{ backgroundColor: c }}
                  className={`w-6.5 h-6.5 rounded-full border-2 transition cursor-pointer ${
                    color === c 
                      ? 'border-[#6366f1] scale-110 shadow-sm' 
                      : 'border-transparent hover:scale-105'
                  }`}
                  onClick={() => {
                    setColor(c);
                    handleUpdate('color', c);
                  }}
                />
              ))}
            </div>
          </div>

          {/* Icon grid */}
          <div>
            <label className="block text-[10.5px] font-bold text-slate-500 mb-2">Icon</label>
            <div className="grid grid-cols-6 gap-2">
              {ICONS.map(i => {
                const IconComp = i.icon;
                return (
                  <button
                    key={i.name}
                    type="button"
                    className={`h-8 w-8 rounded-lg border transition cursor-pointer flex justify-center items-center ${
                      icon === i.name 
                        ? 'bg-[#6366f1]/10 border-[#6366f1] text-[#6366f1] font-bold shadow-2xs' 
                        : 'bg-slate-50 border-slate-200 text-slate-450 hover:text-slate-700'
                    }`}
                    onClick={() => {
                      setIcon(i.name);
                      handleUpdate('icon', i.name);
                    }}
                    title={i.name}
                  >
                    <IconComp className="h-4 w-4" />
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* ACTIONS Section (Mockup buttons layout) */}
      {!isReadOnly && (
        <div className="p-4 border-t border-slate-100 bg-slate-50/30 space-y-2 shrink-0">
          <button
            onClick={() => setIsAddChildOpen(true)}
            className="w-full py-2.5 bg-white hover:bg-slate-50 border border-slate-250 hover:border-slate-350 text-xs font-bold rounded-xl text-slate-700 transition flex items-center justify-center gap-1.5 shadow-2xs cursor-pointer"
          >
            <Plus className="h-4 w-4 text-slate-450 font-bold" />
            Add Child Node
          </button>
          
          <div className="grid grid-cols-2 gap-2">
            <button
              onClick={handleDuplicate}
              className="py-2 bg-white hover:bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-550 hover:text-slate-750 transition flex items-center justify-center gap-1 cursor-pointer shadow-2xs"
            >
              <Copy className="h-3.5 w-3.5 text-slate-400" />
              Duplicate
            </button>
            <button
              onClick={handleDelete}
              className="py-2 bg-white hover:bg-red-50 border border-red-200 rounded-xl text-xs font-bold text-red-500 hover:text-red-650 transition flex items-center justify-center gap-1 cursor-pointer shadow-2xs"
            >
              <Trash2 className="h-3.5 w-3.5 text-red-400" />
              Remove Node
            </button>
          </div>
        </div>
      )}

      {/* Add node overlay */}
      <AddNodeDialog
        isOpen={isAddChildOpen}
        onClose={() => setIsAddChildOpen(false)}
        parentId={node.id}
      />
    </div>
  );
}
