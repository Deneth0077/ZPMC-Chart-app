'use client';

import React, { useState, useEffect } from 'react';
import { useOrgStore } from '@/store/useOrgStore';
import { X, Plus, Wrench, Briefcase, ShieldAlert, Coins, Network, User } from 'lucide-react';

interface AddNodeDialogProps {
  isOpen: boolean;
  onClose: () => void;
  parentId?: string; // Pre-filled parent node if click Add child from a node
}

const DEPARTMENTS = ['Executive', 'Engineering', 'HR & Administration', 'HSE', 'Finance'];

const ICONS = [
  { name: 'Network', icon: Network },
  { name: 'Briefcase', icon: Briefcase },
  { name: 'Wrench', icon: Wrench },
  { name: 'ShieldAlert', icon: ShieldAlert },
  { name: 'Coins', icon: Coins },
  { name: 'User', icon: User }
];

const COLORS = [
  '#1e3a8a', // Dark Navy
  '#2563eb', // Blue
  '#0d9488', // Teal
  '#db2777', // Pink
  '#ea580c', // Orange
  '#ca8a04', // Yellow
  '#4f46e5'  // Indigo
];

export default function AddNodeDialog({ isOpen, onClose, parentId }: AddNodeDialogProps) {
  const { rawNodes, addNode, role } = useOrgStore();

  const [title, setTitle] = useState('');
  const [manager, setManager] = useState('');
  const [employeeCount, setEmployeeCount] = useState(1);
  const [departmentType, setDepartmentType] = useState('Engineering');
  const [description, setDescription] = useState('');
  const [color, setColor] = useState('#2563eb');
  const [icon, setIcon] = useState('Network');
  const [selectedParentId, setSelectedParentId] = useState('');
  const [styleVariant, setStyleVariant] = useState('sub-unit');

  useEffect(() => {
    if (parentId) {
      setSelectedParentId(parentId);
    } else {
      setSelectedParentId('');
    }
  }, [parentId, isOpen]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (role === 'Viewer') return;

    await addNode({
      title,
      manager,
      employeeCount: Number(employeeCount),
      departmentType,
      description,
      color,
      icon,
      parentId: selectedParentId || undefined,
      styleVariant
    });

    // Reset
    setTitle('');
    setManager('');
    setEmployeeCount(1);
    setDescription('');
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 font-sans">
      <div className="w-full max-w-lg glass-panel rounded-xl shadow-2xl overflow-hidden border border-slate-800 text-slate-100 animate-in fade-in zoom-in-95 duration-200">
        
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-800/80">
          <h2 className="text-lg font-semibold flex items-center gap-2">
            <Plus className="h-5 w-5 text-blue-500" />
            Add New Organizational Node
          </h2>
          <button onClick={onClose} className="p-1 hover:bg-slate-800 rounded-lg transition text-slate-400 hover:text-white cursor-pointer">
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="p-6 space-y-4 max-h-[80vh] overflow-y-auto">
          <div className="grid grid-cols-2 gap-4">
            <div className="col-span-2">
              <label className="block text-xs font-semibold text-slate-400 mb-1">Node Title *</label>
              <input
                type="text"
                required
                className="w-full bg-slate-950/40 border border-slate-800 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-blue-500 text-white placeholder-slate-600 transition"
                placeholder="e.g. Electrical Unit Lead"
                value={title}
                onChange={e => setTitle(e.target.value)}
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-400 mb-1">Manager Name</label>
              <input
                type="text"
                className="w-full bg-slate-950/40 border border-slate-800 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-blue-500 text-white placeholder-slate-600 transition"
                placeholder="e.g. Mr. Samantha Perera"
                value={manager}
                onChange={e => setManager(e.target.value)}
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-400 mb-1">Employee Count</label>
              <input
                type="number"
                min="0"
                className="w-full bg-slate-950/40 border border-slate-800 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-blue-500 text-white transition"
                value={employeeCount}
                onChange={e => setEmployeeCount(Number(e.target.value))}
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-400 mb-1">Department Type</label>
              <select
                className="w-full bg-slate-900 border border-slate-800 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-blue-500 text-white transition cursor-pointer"
                value={departmentType}
                onChange={e => setDepartmentType(e.target.value)}
              >
                {DEPARTMENTS.map(dept => (
                  <option key={dept} value={dept}>{dept}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-400 mb-1">Reporting Parent Node</label>
              <select
                className="w-full bg-slate-900 border border-slate-800 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-blue-500 text-white transition cursor-pointer"
                value={selectedParentId}
                onChange={e => setSelectedParentId(e.target.value)}
                disabled={!!parentId}
              >
                <option value="">[None - Become Root Node]</option>
                {rawNodes.map(node => (
                  <option key={node.id} value={node.id}>
                    {node.title} ({node.manager || 'No Manager'})
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-400 mb-1">Node Style Variant</label>
            <select
              className="w-full bg-slate-900 border border-slate-800 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-blue-500 text-white transition cursor-pointer"
              value={styleVariant}
              onChange={e => setStyleVariant(e.target.value)}
            >
              <option value="executive">Executive Solid Card</option>
              <option value="department">Department Head Border</option>
              <option value="sub-unit">Standard Sub-unit Card</option>
              <option value="team-header">Solid Header block</option>
              <option value="stacked-item">Stacked Sub-item</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-400 mb-1">Role / Unit Description</label>
            <textarea
              rows={2}
              className="w-full bg-slate-950/40 border border-slate-800 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-blue-500 text-white placeholder-slate-600 transition resize-none"
              placeholder="Provide a brief statement of core functions..."
              value={description}
              onChange={e => setDescription(e.target.value)}
            />
          </div>

          {/* Theme / Visual fields */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-400 mb-2">Accent Theme Color</label>
              <div className="flex flex-wrap gap-2">
                {COLORS.map(c => (
                  <button
                    key={c}
                    type="button"
                    style={{ backgroundColor: c }}
                    className={`w-6 h-6 rounded-full border transition cursor-pointer ${
                      color === c ? 'border-white scale-110 shadow-lg' : 'border-transparent hover:scale-105'
                    }`}
                    onClick={() => setColor(c)}
                  />
                ))}
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-400 mb-2">Display Icon</label>
              <div className="grid grid-cols-6 gap-2">
                {ICONS.map(i => {
                  const IconComponent = i.icon;
                  return (
                    <button
                      key={i.name}
                      type="button"
                      className={`p-1.5 rounded-lg border transition cursor-pointer flex justify-center items-center ${
                        icon === i.name 
                          ? 'bg-blue-600/35 border-blue-500 text-blue-400' 
                          : 'bg-slate-950/40 border-slate-800 text-slate-400 hover:text-slate-200'
                      }`}
                      onClick={() => setIcon(i.name)}
                      title={i.name}
                    >
                      <IconComponent className="h-4 w-4" />
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Action buttons */}
          <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-800/80">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 bg-slate-850 hover:bg-slate-800 border border-slate-800 rounded-lg text-sm text-slate-300 hover:text-white transition cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white rounded-lg text-sm font-medium transition cursor-pointer shadow-lg shadow-blue-500/10"
            >
              Create Node
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
