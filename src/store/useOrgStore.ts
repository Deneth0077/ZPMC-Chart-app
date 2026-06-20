import { create } from 'zustand';
import { OrgNode, OrgTheme, ConnectorStyle, OrgSettings, UserRole, ActivityLogEntry } from '@/types';
import { getLayoutedElements } from '@/utils/layout';

interface OrgState {
  // Data State
  rawNodes: OrgNode[];
  nodes: any[];
  edges: any[];
  collapsedNodeIds: Set<string>;
  selectedNodeId: string | null;
  isLoading: boolean;

  // Visual/Config Settings
  companyName: string;
  logo: string;
  theme: OrgTheme;
  connectorStyle: ConnectorStyle;
  connectorColor: string;
  layoutDirection: 'TB' | 'LR';

  // Search & Filter State
  searchQuery: string;
  filterDeptType: string;
  filterEmployeeMin: number | null;
  filterEmployeeMax: number | null;

  // History State (Undo / Redo)
  undoStack: OrgNode[][];
  redoStack: OrgNode[][];

  // System & User Auth State
  role: UserRole;
  activityLog: ActivityLogEntry[];

  // Actions
  setRole: (role: UserRole) => void;
  fetchData: () => Promise<void>;
  addNode: (nodeData: Omit<OrgNode, 'id' | 'children'>) => Promise<void>;
  updateNode: (id: string, data: Partial<Omit<OrgNode, 'id' | 'children'>>) => Promise<void>;
  deleteNode: (id: string) => Promise<void>;
  moveNode: (nodeId: string, newParentId: string | undefined) => Promise<void>;
  toggleCollapse: (id: string) => void;
  expandAll: () => void;
  collapseAll: () => void;
  setSelectedNodeId: (id: string | null) => void;
  
  // History Actions
  undo: () => void;
  redo: () => void;

  // Search & Filter Actions
  setSearchQuery: (query: string) => void;
  setFilterDeptType: (type: string) => void;
  setFilters: (min: number | null, max: number | null) => void;

  // Settings Actions
  updateSettings: (settings: Partial<OrgSettings>) => Promise<void>;
  setLayoutDirection: (dir: 'TB' | 'LR') => void;
  importJson: (jsonString: string) => Promise<boolean>;
  logActivity: (message: string) => void;
  resetSeed: () => Promise<void>;
  // React Flow Instance for global viewport actions (zoom/fit/export)
  reactFlowInstance: any | null;
  setReactFlowInstance: (instance: any) => void;

  // Visual View Mode (2D / 3D Canvas Switcher)
  viewMode: '2D' | '3D';
  setViewMode: (mode: '2D' | '3D') => void;
}

// Helper to deep clone OrgNodes array
const cloneNodes = (nodes: OrgNode[]): OrgNode[] => {
  return JSON.parse(JSON.stringify(nodes));
};

export const useOrgStore = create<OrgState>((set, get) => {
  // Helper to re-layout based on current state
  const syncLayout = (rawNodesList?: OrgNode[], collapsedSet?: Set<string>, dir?: 'TB' | 'LR') => {
    const state = get();
    const activeRaw = rawNodesList || state.rawNodes;
    const activeCollapsed = collapsedSet || state.collapsedNodeIds;
    const activeDir = dir || state.layoutDirection;

    const { nodes, edges } = getLayoutedElements(activeRaw, activeCollapsed, activeDir);
    
    // Customize edges based on style settings
    const formattedEdges = edges.map(edge => ({
      ...edge,
      type: state.connectorStyle === 'bezier' ? 'default' : state.connectorStyle,
      style: {
        stroke: state.connectorColor,
        strokeWidth: 2
      }
    }));

    set({ nodes, edges: formattedEdges });
  };

  // Helper to log user activities
  const logActivity = (message: string) => {
    const newLog: ActivityLogEntry = {
      id: Math.random().toString(36).substring(2, 9),
      timestamp: new Date().toLocaleTimeString(),
      message,
      user: get().role === 'Super Admin' ? 'ZPMC Super Admin' : get().role === 'Admin' ? 'HR Admin' : 'ZPMC Viewer',
      role: get().role
    };
    set(state => ({
      activityLog: [newLog, ...state.activityLog].slice(0, 100) // Keep last 100 entries
    }));
  };

  const pushToUndo = () => {
    const current = cloneNodes(get().rawNodes);
    set(state => ({
      undoStack: [...state.undoStack, current],
      redoStack: [] // Clear redo stack on new action
    }));
  };

  return {
    // Initial State
    rawNodes: [],
    nodes: [],
    edges: [],
    collapsedNodeIds: new Set<string>(),
    selectedNodeId: null,
    isLoading: false,
    reactFlowInstance: null,
    viewMode: '2D',

    companyName: 'ZPMC Lanka',
    logo: '',
    theme: 'light',
    connectorStyle: 'smoothstep',
    connectorColor: '#3b82f6',
    layoutDirection: 'TB',

    searchQuery: '',
    filterDeptType: '',
    filterEmployeeMin: null,
    filterEmployeeMax: null,

    undoStack: [],
    redoStack: [],

    role: 'Super Admin',
    activityLog: [],

    // Actions
    setRole: (role) => {
      set({ role });
      logActivity(`Switched role session to ${role}`);
    },

    setReactFlowInstance: (instance) => {
      set({ reactFlowInstance: instance });
    },

    setViewMode: (mode) => {
      set({ viewMode: mode });
      logActivity(`Switched visual canvas view mode to ${mode}.`);
    },

    fetchData: async () => {
      set({ isLoading: true });
      try {
        // 1. Fetch organization settings
        const orgRes = await fetch('/api/organization');
        const orgData = await orgRes.json();
        
        if (orgData.success && orgData.organization) {
          const org = orgData.organization;
          set({
            companyName: org.companyName,
            logo: org.logo,
            theme: org.theme,
            connectorStyle: org.connectorStyle,
            connectorColor: org.connectorColor,
          });
        }

        // 2. Fetch all nodes
        const nodesRes = await fetch('/api/nodes');
        const nodesData = await nodesRes.json();

        if (nodesData.success && nodesData.nodes) {
          const rawList: OrgNode[] = nodesData.nodes.map((n: any) => ({
            id: n._id,
            title: n.title,
            manager: n.manager,
            employeeCount: n.employeeCount,
            description: n.description,
            departmentType: n.departmentType,
            color: n.color,
            icon: n.icon,
            parentId: n.parentId || undefined,
            styleVariant: n.styleVariant || 'sub-unit',
            children: []
          }));

          set({ rawNodes: rawList });
          syncLayout(rawList);
          logActivity('Successfully loaded company hierarchy from server.');
        }
      } catch (error) {
        console.error('Failed to load data:', error);
        logActivity('Error connecting to database. Running on client fallback.');
      } finally {
        set({ isLoading: false });
      }
    },

    addNode: async (nodeData) => {
      if (get().role === 'Viewer') return;
      pushToUndo();
      set({ isLoading: true });

      try {
        const res = await fetch('/api/nodes', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(nodeData)
        });
        const result = await res.json();

        if (result.success && result.node) {
          const newNode: OrgNode = {
            id: result.node._id,
            title: result.node.title,
            manager: result.node.manager,
            employeeCount: result.node.employeeCount,
            description: result.node.description,
            departmentType: result.node.departmentType,
            color: result.node.color,
            icon: result.node.icon,
            parentId: result.node.parentId || undefined,
            styleVariant: result.node.styleVariant || 'sub-unit',
            children: []
          };

          const updatedRawNodes = [...get().rawNodes, newNode];
          set({ rawNodes: updatedRawNodes });
          syncLayout(updatedRawNodes);
          logActivity(`Added node "${newNode.title}" reporting to ${nodeData.parentId ? 'node ID ' + nodeData.parentId : 'Root'}.`);
        }
      } catch (err) {
        console.error(err);
        logActivity('Failed to add node to database.');
      } finally {
        set({ isLoading: false });
      }
    },

    updateNode: async (id, data) => {
      if (get().role === 'Viewer') return;
      pushToUndo();

      // Optimistically update client store first for instant UI response
      const oldRaw = cloneNodes(get().rawNodes);
      const updatedRaw = get().rawNodes.map(n => {
        if (n.id === id) {
          return { ...n, ...data };
        }
        return n;
      });

      set({ rawNodes: updatedRaw });
      syncLayout(updatedRaw);

      try {
        const res = await fetch(`/api/nodes/${id}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(data)
        });
        const result = await res.json();
        if (result.success && result.node) {
          logActivity(`Updated details for node "${result.node.title}".`);
        } else {
          // Revert if API failed
          set({ rawNodes: oldRaw });
          syncLayout(oldRaw);
          logActivity('Failed to update node. Database write error.');
        }
      } catch (err) {
        console.error(err);
        set({ rawNodes: oldRaw });
        syncLayout(oldRaw);
        logActivity('Failed to sync node edits to server.');
      }
    },

    deleteNode: async (id) => {
      if (get().role === 'Viewer') return;
      pushToUndo();
      set({ isLoading: true });

      const targetNode = get().rawNodes.find(n => n.id === id);
      if (!targetNode) return;

      try {
        const res = await fetch(`/api/nodes/${id}`, { method: 'DELETE' });
        const result = await res.json();

        if (result.success) {
          // Adjust client state: remove node and reparent its children to its parent
          const parentId = targetNode.parentId;
          const updatedRawNodes = get().rawNodes
            .filter(n => n.id !== id)
            .map(n => {
              if (n.parentId === id) {
                return { ...n, parentId: parentId };
              }
              return n;
            });

          set({ rawNodes: updatedRawNodes, selectedNodeId: null });
          syncLayout(updatedRawNodes);
          logActivity(`Deleted node "${targetNode.title}" and reparented its sub-branches.`);
        }
      } catch (err) {
        console.error(err);
        logActivity(`Failed to delete node "${targetNode.title}".`);
      } finally {
        set({ isLoading: false });
      }
    },

    moveNode: async (nodeId, newParentId) => {
      if (get().role === 'Viewer') return;
      
      // Prevent cyclical loops: cannot parent a node to itself or to its children
      if (nodeId === newParentId) return;
      
      const isDescendant = (parent: string, child: string): boolean => {
        let curr = get().rawNodes.find(n => n.id === child);
        while (curr && curr.parentId) {
          if (curr.parentId === parent) return true;
          const parentId = curr.parentId;
          curr = get().rawNodes.find(n => n.id === parentId);
        }
        return false;
      };

      if (newParentId && isDescendant(nodeId, newParentId)) {
        logActivity('Drag & Drop rejected: Cannot drag a parent node into its own child branch.');
        return;
      }

      pushToUndo();
      
      const targetNode = get().rawNodes.find(n => n.id === nodeId);
      if (!targetNode) return;

      const oldRaw = cloneNodes(get().rawNodes);
      
      // Update local state first (optimistic UI render)
      const updatedRaw = get().rawNodes.map(n => {
        if (n.id === nodeId) {
          return { ...n, parentId: newParentId || undefined };
        }
        return n;
      });

      set({ rawNodes: updatedRaw });
      syncLayout(updatedRaw);

      try {
        const res = await fetch(`/api/nodes/${nodeId}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ parentId: newParentId || null })
        });
        const result = await res.json();
        
        if (result.success) {
          const newParent = newParentId ? get().rawNodes.find(n => n.id === newParentId)?.title : 'Root';
          logActivity(`Moved node "${targetNode.title}" under new parent "${newParent}".`);
        } else {
          // Revert on DB error
          set({ rawNodes: oldRaw });
          syncLayout(oldRaw);
          logActivity('Database error moving node. Reverting tree changes.');
        }
      } catch (err) {
        console.error(err);
        set({ rawNodes: oldRaw });
        syncLayout(oldRaw);
        logActivity('Connection error. Reverted tree hierarchy.');
      }
    },

    toggleCollapse: (id) => {
      set(state => {
        const nextCollapsed = new Set(state.collapsedNodeIds);
        if (nextCollapsed.has(id)) {
          nextCollapsed.delete(id);
        } else {
          nextCollapsed.add(id);
        }
        
        // Defer syncing layout inside state setter
        setTimeout(() => syncLayout(undefined, nextCollapsed), 0);
        return { collapsedNodeIds: nextCollapsed };
      });
    },

    expandAll: () => {
      const emptySet = new Set<string>();
      set({ collapsedNodeIds: emptySet });
      syncLayout(undefined, emptySet);
      logActivity('Expanded all branches in the hierarchy.');
    },

    collapseAll: () => {
      // Find all nodes that are parents (have at least one child)
      const parentIds = new Set<string>();
      get().rawNodes.forEach(node => {
        if (node.parentId) {
          parentIds.add(node.parentId);
        }
      });
      set({ collapsedNodeIds: parentIds });
      syncLayout(undefined, parentIds);
      logActivity('Collapsed all branches in the hierarchy.');
    },

    setSelectedNodeId: (id) => {
      set({ selectedNodeId: id });
    },

    undo: () => {
      const { undoStack, rawNodes } = get();
      if (undoStack.length === 0) return;

      const previous = undoStack[undoStack.length - 1];
      const nextUndo = undoStack.slice(0, -1);
      const current = cloneNodes(rawNodes);

      set(state => ({
        rawNodes: previous,
        undoStack: nextUndo,
        redoStack: [...state.redoStack, current]
      }));

      syncLayout(previous);
      logActivity('Performed Undo action.');
    },

    redo: () => {
      const { redoStack, rawNodes } = get();
      if (redoStack.length === 0) return;

      const next = redoStack[redoStack.length - 1];
      const nextRedo = redoStack.slice(0, -1);
      const current = cloneNodes(rawNodes);

      set(state => ({
        rawNodes: next,
        redoStack: nextRedo,
        undoStack: [...state.undoStack, current]
      }));

      syncLayout(next);
      logActivity('Performed Redo action.');
    },

    setSearchQuery: (query) => {
      set({ searchQuery: query });
    },

    setFilterDeptType: (type) => {
      set({ filterDeptType: type });
    },

    setFilters: (min, max) => {
      set({ filterEmployeeMin: min, filterEmployeeMax: max });
    },

    updateSettings: async (settings) => {
      if (get().role === 'Viewer') return;
      
      // Visual feedback happens instantly
      set(state => ({
        companyName: settings.companyName ?? state.companyName,
        logo: settings.logo ?? state.logo,
        theme: settings.theme ?? state.theme,
        connectorStyle: settings.connectorStyle ?? state.connectorStyle,
        connectorColor: settings.connectorColor ?? state.connectorColor,
      }));

      // Refresh layout if connector configurations changed
      setTimeout(() => syncLayout(), 0);

      try {
        const res = await fetch('/api/organization', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(settings)
        });
        const result = await res.json();
        if (result.success) {
          logActivity('Saved updated organization settings to server.');
        }
      } catch (err) {
        console.error(err);
        logActivity('Failed to synchronize organization settings to server.');
      }
    },

    setLayoutDirection: (dir) => {
      set({ layoutDirection: dir });
      syncLayout(undefined, undefined, dir);
      logActivity(`Changed organization layout direction to ${dir === 'TB' ? 'Vertical' : 'Horizontal'}.`);
    },

    logActivity: (message) => logActivity(message),

    importJson: async (jsonString) => {
      if (get().role !== 'Super Admin') return false;
      set({ isLoading: true });

      try {
        const importedData = JSON.parse(jsonString);
        
        if (!Array.isArray(importedData)) {
          logActivity('JSON Import failed: Root structure must be a list of flat nodes.');
          return false;
        }

        // Wipe DB and load imported structure
        // 1. Delete all nodes first
        await fetch('/api/nodes', { method: 'DELETE' }); // Let's support custom delete bulk or seed structure instead
        // To be safe, we will call seed endpoint or save individually.
        // Let's call API route to clear all and write all. We can add a custom import/restore endpoint, 
        // or loop calls. For maximum safety, let's POST each node to the database.
        
        // A simple batch upload logic:
        const response = await fetch('/api/organization', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ reset: true, importedNodes: importedData })
        });
        // We will make sure the import is parsed correctly.
        // Let's create an API route or simply send a seed API to clear and replace:
        // Let's write a batch import handler inside our api/organization route if we want,
        // or call api/nodes individually. Let's do it clean: we can write an import API, or
        // let the client upload them. We will add a PUT /api/organization to restore all nodes.
        // For now, let's implement the import in store directly by making a bulk save!
        // We'll write a clean api/organization/restore API endpoint that clears DB and saves all.
        // Let's call it:
        const importRes = await fetch('/api/organization', {
          method: 'PUT', // We will write a PUT handler for importing
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ nodes: importedData })
        });

        const importResult = await importRes.json();
        if (importResult.success) {
          await get().fetchData();
          logActivity('Restored complete organization structure from JSON.');
          return true;
        }
        
        logActivity('Failed to restore organization from JSON.');
        return false;
      } catch (err) {
        console.error(err);
        logActivity('JSON Import failed: Invalid file structure or JSON formatting.');
        return false;
      } finally {
        set({ isLoading: false });
      }
    },

    resetSeed: async () => {
      set({ isLoading: true });
      try {
        const res = await fetch('/api/seed');
        const data = await res.json();
        if (data.success) {
          await get().fetchData();
          logActivity('Successfully reset and seeded visual ZPMC Lanka hierarchy.');
        }
      } catch (err) {
        console.error(err);
        logActivity('Failed to seed default visual structure.');
      } finally {
        set({ isLoading: false });
      }
    }
  };
});
