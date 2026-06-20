'use client';

import React from 'react';
import { useOrgStore } from '@/store/useOrgStore';
import { X, ClipboardList, Shield, UserCheck, Eye, Trash, RotateCcw } from 'lucide-react';

interface ActivityLogProps {
  isOpen: boolean;
  onClose: () => void;
}

export default function ActivityLog({ isOpen, onClose }: ActivityLogProps) {
  const { activityLog, role } = useOrgStore();

  if (!isOpen) return null;

  const getRoleIcon = (logRole: string) => {
    switch (logRole) {
      case 'Super Admin':
        return <Shield className="h-3.5 w-3.5 text-emerald-500 shrink-0" />;
      case 'Admin':
        return <UserCheck className="h-3.5 w-3.5 text-blue-500 shrink-0" />;
      default:
        return <Eye className="h-3.5 w-3.5 text-slate-500 shrink-0" />;
    }
  };

  return (
    <div className="w-80 h-full bg-[var(--sidebar-bg)] border-l border-[var(--border-color)] flex flex-col font-sans overflow-hidden text-slate-100 transition-all duration-300 shadow-2xl animate-in slide-in-from-right duration-200">
      
      {/* Header */}
      <div className="p-4 border-b border-[var(--border-color)] flex items-center justify-between">
        <h3 className="text-xs font-semibold text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
          <ClipboardList className="h-4 w-4 text-blue-500" />
          System Activity Log
        </h3>
        <button
          onClick={onClose}
          className="p-1 hover:bg-slate-900 rounded-lg text-slate-400 hover:text-white transition cursor-pointer"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {/* Log list */}
      <div className="flex-1 overflow-y-auto p-4 space-y-3">
        {activityLog.length === 0 ? (
          <div className="text-center py-12 text-slate-600 text-xs italic">
            No system actions recorded in this session.
          </div>
        ) : (
          activityLog.map((log) => (
            <div
              key={log.id}
              className="p-2.5 bg-slate-950/40 border border-slate-900/60 rounded-lg space-y-1 text-xs"
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-1">
                  {getRoleIcon(log.role)}
                  <span className="font-semibold text-slate-300 text-[10.5px] truncate max-w-[120px]" title={log.user}>
                    {log.user}
                  </span>
                </div>
                <span className="text-[9.5px] text-slate-600">{log.timestamp}</span>
              </div>
              <p className="text-slate-400 text-[11px] leading-relaxed select-all">
                {log.message}
              </p>
            </div>
          ))
        )}
      </div>

      {/* Footer warning info */}
      <div className="p-3 bg-slate-950/70 border-t border-[var(--border-color)] text-[10px] text-slate-500 text-center">
        Showing last {activityLog.length} system occurrences.
      </div>
    </div>
  );
}
