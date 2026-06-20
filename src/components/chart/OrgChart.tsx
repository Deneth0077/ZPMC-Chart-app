'use client';

import React, { useState, useCallback, useMemo, useEffect } from 'react';
import {
  ReactFlow,
  Background,
  useReactFlow,
  ReactFlowProvider,
  BackgroundVariant,
  useStore
} from '@xyflow/react';
import '@xyflow/react/dist/style.css';
import ThreeBackground from './ThreeBackground';
import { useOrgStore } from '@/store/useOrgStore';
import CustomNode from './CustomNode';
import AddNodeDialog from '../dialogs/AddNodeDialog';
import { Maximize2, Plus, Edit, Trash2, Eye } from 'lucide-react';

const nodeTypes = {
  orgNode: CustomNode,
};

function OrgChartContent() {
  const {
    nodes,
    edges,
    moveNode,
    deleteNode,
    setSelectedNodeId,
    setReactFlowInstance,
    role
  } = useOrgStore();

  const reactFlow = useReactFlow();
  const { zoomIn, zoomOut, fitView } = reactFlow;
  
  // Get active viewport transform for 3D parallax background
  const transform = useStore((s) => s.transform) || [0, 0, 1];
  const zoomValue = transform[2] || 1;

  // Set the React Flow instance in store for global bounds-aware exporting
  useEffect(() => {
    setReactFlowInstance(reactFlow);
    return () => setReactFlowInstance(null);
  }, [reactFlow, setReactFlowInstance]);

  const [contextMenu, setContextMenu] = useState<{ id: string; x: number; y: number } | null>(null);
  const [isAddChildOpen, setIsAddChildOpen] = useState(false);
  const [activeParentId, setActiveParentId] = useState<string | undefined>(undefined);

  const isReadOnly = role === 'Viewer';

  // React Flow connection callback: reparent target node to source node
  const onConnect = useCallback((connection: any) => {
    if (isReadOnly) return;
    if (connection.source && connection.target) {
      // source is the parent, target is the child
      moveNode(connection.target, connection.source);
    }
  }, [moveNode, isReadOnly]);

  // Handle right-click on nodes to trigger context menu
  const onNodeContextMenu = useCallback((event: React.MouseEvent, node: any) => {
    event.preventDefault();
    setContextMenu({
      id: node.id,
      x: event.clientX,
      y: event.clientY,
    });
  }, []);

  // Clear context menu on canvas click
  const onPaneClick = useCallback(() => {
    setContextMenu(null);
  }, []);

  // Toggle fullscreen mode
  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen().catch((err) => {
        console.error(`Error enabling fullscreen: ${err.message}`);
      });
    } else {
      document.exitFullscreen();
    }
  };

  const selectedNode = useMemo(() => {
    if (!contextMenu) return null;
    return nodes.find(n => n.id === contextMenu.id);
  }, [contextMenu, nodes]);

  return (
    <div className={`w-full h-full relative ${isReadOnly ? 'mode-readonly' : ''}`} onClick={onPaneClick}>
      
      {/* Primary React Flow element */}
      <ReactFlow
        nodes={nodes}
        edges={edges}
        nodeTypes={nodeTypes}
        onConnect={onConnect}
        onNodeContextMenu={onNodeContextMenu}
        onPaneClick={onPaneClick}
        fitView
        fitViewOptions={{ padding: 0.1 }}
        minZoom={0.2}
        maxZoom={1.5}
      >
        {/* 3D Constellation Parallax Background */}
        <ThreeBackground transform={transform} />
        
        <Background variant={BackgroundVariant.Dots} gap={18} size={1.2} color="#cbd5e1" />
        
        {/* Minimal Zoom Controls (Bottom Right) */}
        <div className="absolute bottom-5 right-5 z-20 flex flex-col gap-2 shadow-xs select-none">
          <button
            onClick={() => zoomIn()}
            className="w-8 h-8 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg flex items-center justify-center font-bold text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition cursor-pointer text-sm"
            title="Zoom In"
          >
            +
          </button>
          <button
            onClick={() => zoomOut()}
            className="w-8 h-8 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg flex items-center justify-center font-bold text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition cursor-pointer text-sm"
            title="Zoom Out"
          >
            -
          </button>
          <button
            onClick={() => fitView({ duration: 300 })}
            className="w-8 py-1.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg flex items-center justify-center font-black text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition cursor-pointer text-[9px]"
            title="Fit View"
          >
            FIT
          </button>
        </div>

      </ReactFlow>

      {/* Context Menu Overlay */}
      {contextMenu && selectedNode && (
        <div
          style={{ top: contextMenu.y - 10, left: contextMenu.x - 10 }}
          className="fixed z-50 w-44 bg-white rounded-xl shadow-xl border border-slate-200 p-1 text-slate-700 font-sans text-xs animate-in fade-in zoom-in-95 duration-100"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="px-2.5 py-1 text-[10px] text-slate-400 font-bold border-b border-slate-100 uppercase tracking-wide">
            {selectedNode.data.title}
          </div>

          <button
            onClick={() => {
              setSelectedNodeId(selectedNode.id);
              setContextMenu(null);
            }}
            className="w-full text-left px-2.5 py-1.5 hover:bg-slate-50 rounded-lg flex items-center gap-2 transition cursor-pointer text-slate-600 font-medium"
          >
            <Edit className="h-3.5 w-3.5 text-blue-500" />
            Inspect Details
          </button>

          {!isReadOnly && (
            <>
              <button
                onClick={() => {
                  setActiveParentId(selectedNode.id);
                  setIsAddChildOpen(true);
                  setContextMenu(null);
                }}
                className="w-full text-left px-2.5 py-1.5 hover:bg-slate-50 rounded-lg flex items-center gap-2 transition cursor-pointer text-slate-600 font-medium"
              >
                <Plus className="h-3.5 w-3.5 text-emerald-500" />
                Add Reporting Node
              </button>
              
              <button
                onClick={() => {
                  if (confirm(`Delete node "${selectedNode.data.title}"?`)) {
                    deleteNode(selectedNode.id);
                  }
                  setContextMenu(null);
                }}
                className="w-full text-left px-2.5 py-1.5 hover:bg-red-50 rounded-lg text-red-650 hover:text-red-700 flex items-center gap-2 transition cursor-pointer border-t border-slate-100 mt-1 pt-1.5 font-semibold"
              >
                <Trash2 className="h-3.5 w-3.5 text-red-500" />
                Delete Node
              </button>
            </>
          )}
        </div>
      )}

      {/* Add node dialog */}
      <AddNodeDialog
        isOpen={isAddChildOpen}
        onClose={() => {
          setIsAddChildOpen(false);
          setActiveParentId(undefined);
        }}
        parentId={activeParentId}
      />
    </div>
  );
}

export default function OrgChart() {
  return (
    <ReactFlowProvider>
      <OrgChartContent />
    </ReactFlowProvider>
  );
}
