'use client';

import React from 'react';
import { useOrgStore } from '@/store/useOrgStore';
import { OrgNode } from '@/types';
import { ChevronDown, ChevronRight, Briefcase, Wrench, ShieldAlert, Coins, Network, User } from 'lucide-react';

export default function TreeView() {
  const { rawNodes, collapsedNodeIds, toggleCollapse, selectedNodeId, setSelectedNodeId, searchQuery } = useOrgStore();

  // Map nodes for quick child lookup
  const nodeMap = new Map<string, OrgNode>();
  rawNodes.forEach(node => nodeMap.set(node.id, { ...node, children: [] }));

  const roots: OrgNode[] = [];
  rawNodes.forEach(node => {
    const parentId = node.parentId;
    const mappedNode = nodeMap.get(node.id)!;
    if (parentId && nodeMap.has(parentId)) {
      const parent = nodeMap.get(parentId)!;
      parent.children.push(mappedNode);
    } else {
      roots.push(mappedNode);
    }
  });

  const getIcon = (iconName?: string) => {
    switch (iconName) {
      case 'Briefcase': return Briefcase;
      case 'Wrench': return Wrench;
      case 'ShieldAlert': return ShieldAlert;
      case 'Coins': return Coins;
      case 'User': return User;
      default: return Network;
    }
  };

  // Check if search matches the node
  const matchesSearch = (node: OrgNode) => {
    if (!searchQuery) return false;
    const q = searchQuery.toLowerCase();
    return (
      node.title.toLowerCase().includes(q) ||
      (node.manager && node.manager.toLowerCase().includes(q)) ||
      (node.departmentType && node.departmentType.toLowerCase().includes(q))
    );
  };

  // Render a single tree node recursively
  const TreeNode = ({ node, level = 0 }: { node: OrgNode; level: number }) => {
    const hasChildren = node.children.length > 0;
    const isCollapsed = collapsedNodeIds.has(node.id);
    const isSelected = selectedNodeId === node.id;
    const isHighlighted = matchesSearch(node);
    
    const NodeIcon = getIcon(node.icon);

    return (
      <div className="font-sans text-xs">
        {/* Row */}
        <div
          style={{ paddingLeft: `${level * 12 + 6}px` }}
          className={`flex items-center gap-1.5 py-1.5 pr-2 rounded-md transition duration-200 cursor-pointer ${
            isSelected 
              ? 'bg-blue-600/20 text-blue-200 border-l-2 border-blue-500' 
              : 'hover:bg-slate-900/50 text-slate-300'
          } ${isHighlighted ? 'bg-amber-600/10 text-amber-200 border-l-2 border-amber-500' : ''}`}
          onClick={(e) => {
            e.stopPropagation();
            setSelectedNodeId(node.id);
            
            // Focus on React Flow Node
            const element = document.querySelector(`[data-id="${node.id}"]`);
            if (element) {
              element.scrollIntoView({ behavior: 'smooth', block: 'center', inline: 'center' });
            }
          }}
        >
          {/* Chevron for collapse/expand */}
          {hasChildren ? (
            <button
              onClick={(e) => {
                e.stopPropagation();
                toggleCollapse(node.id);
              }}
              className="p-0.5 hover:bg-slate-800 rounded transition text-slate-400 hover:text-slate-100 cursor-pointer"
            >
              {isCollapsed ? <ChevronRight className="h-3 w-3" /> : <ChevronDown className="h-3 w-3" />}
            </button>
          ) : (
            <div className="w-4" />
          )}

          {/* Icon */}
          <NodeIcon style={{ color: node.color || '#3b82f6' }} className="h-3.5 w-3.5 shrink-0" />

          {/* Details */}
          <div className="flex-1 min-w-0">
            <div className="font-medium truncate text-slate-200">{node.title}</div>
            {node.manager && (
              <div className="text-[10px] text-slate-500 truncate mt-0.5">Mgr: {node.manager}</div>
            )}
          </div>
          
          {node.employeeCount && node.employeeCount > 0 ? (
            <span className="text-[9px] px-1 bg-slate-900 border border-slate-800 text-slate-500 rounded font-semibold shrink-0">
              {node.employeeCount}
            </span>
          ) : null}
        </div>

        {/* Child rows */}
        {hasChildren && !isCollapsed && (
          <div className="mt-0.5 space-y-0.5 animate-in fade-in duration-200">
            {node.children.map(child => (
              <TreeNode key={child.id} node={child} level={level + 1} />
            ))}
          </div>
        )}
      </div>
    );
  };

  if (roots.length === 0) {
    return (
      <div className="text-center py-6 text-slate-600 text-xs italic">
        No hierarchy loaded. Click "Seed Organization" above to import the default structure.
      </div>
    );
  }

  return (
    <div className="space-y-1">
      {roots.map(root => (
        <TreeNode key={root.id} node={root} level={0} />
      ))}
    </div>
  );
}
