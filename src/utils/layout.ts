import { OrgNode } from '@/types';

interface PositionedNode {
  id: string;
  x: number;
  y: number;
  width: number;
  height: number;
}

// Custom dimension helpers by variant to match mockup rendering
export const getNodeHeight = (variant?: string) => {
  switch (variant) {
    case 'stacked-item': return 52;
    case 'team-header': return 54;
    default: return 75; // Normal department/sub-unit cards
  }
};

export const getNodeWidth = (variant?: string) => {
  switch (variant) {
    case 'stacked-item': return 200;
    case 'team-header': return 240;
    default: return 260;
  }
};

/**
 * Custom hierarchical tree layout utility.
 * Arranges nodes symmetrically to prevent overlap and support dynamic expand/collapse.
 * Packs vertical columns tightly using dynamic margins.
 */
export function getLayoutedElements(
  rawNodes: OrgNode[],
  collapsedNodeIds: Set<string>,
  direction: 'TB' | 'LR' = 'TB'
) {
  // 1. Build an index map and identify root nodes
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

  const siblingSpacing = 35; // Spacing between siblings
  const positions: Map<string, PositionedNode> = new Map();

  // Helper: check if a node is collapsed or any of its ancestors are collapsed
  const isHidden = (nodeId: string): boolean => {
    let currentId = nodeId;
    const current = rawNodes.find(n => n.id === currentId);
    if (!current) return true;
    
    let parentId = current.parentId;
    while (parentId) {
      if (collapsedNodeIds.has(parentId)) {
        return true;
      }
      const parent = rawNodes.find(n => n.id === parentId);
      parentId = parent?.parentId;
    }
    return false;
  };

  // Subtree layout structure
  interface SubtreeInfo {
    width: number;
    height: number;
  }

  // Recursive Pass 1: Compute subtree dimensions
  const computeSubtreeDimensions = (node: OrgNode): SubtreeInfo => {
    const currentWidth = getNodeWidth(node.styleVariant);
    const currentHeight = getNodeHeight(node.styleVariant);

    if (collapsedNodeIds.has(node.id) || node.children.length === 0) {
      return { width: currentWidth, height: currentHeight };
    }

    let childrenWidth = 0;
    let maxChildHeight = 0;

    node.children.forEach((child, index) => {
      const childDim = computeSubtreeDimensions(child);
      childrenWidth += childDim.width;
      if (index < node.children.length - 1) {
        childrenWidth += siblingSpacing;
      }
      maxChildHeight = Math.max(maxChildHeight, childDim.height);
    });

    // If children are stacked items, space them close:
    // - 0px if parent is also a stacked item (to form a single box)
    // - 24px if parent is a team-header or sub-unit (gap for dashed connection line)
    let spacing = 55;
    if (node.children[0].styleVariant === 'stacked-item') {
      spacing = node.styleVariant === 'stacked-item' ? 0 : 24;
    }

    return {
      width: Math.max(currentWidth, childrenWidth),
      height: currentHeight + spacing + maxChildHeight
    };
  };

  // Recursive Pass 2: Position nodes
  const positionSubtree = (
    node: OrgNode,
    startX: number,
    parentY: number,
    subtreeInfo: SubtreeInfo
  ) => {
    const isLR = direction === 'LR';
    const currentWidth = getNodeWidth(node.styleVariant);
    const currentHeight = getNodeHeight(node.styleVariant);
    
    let x = 0;
    let y = parentY;

    if (isLR) {
      x = parentY;
    } else {
      y = parentY;
    }

    if (collapsedNodeIds.has(node.id) || node.children.length === 0) {
      if (isLR) {
        positions.set(node.id, { 
          id: node.id, 
          x, 
          y: startX + (subtreeInfo.width - currentHeight) / 2, 
          width: currentWidth, 
          height: currentHeight 
        });
      } else {
        positions.set(node.id, { 
          id: node.id, 
          x: startX + (subtreeInfo.width - currentWidth) / 2, 
          y, 
          width: currentWidth, 
          height: currentHeight 
        });
      }
      return;
    }

    // Position children first to find their boundaries
    let currentX = startX;
    const childrenPositions: number[] = [];

    let spacing = 55;
    if (node.children[0].styleVariant === 'stacked-item') {
      spacing = node.styleVariant === 'stacked-item' ? 0 : 24;
    }
    const nextParentY = parentY + currentHeight + spacing;

    node.children.forEach(child => {
      const childDim = computeSubtreeDimensions(child);
      positionSubtree(child, currentX, nextParentY, childDim);
      
      const pos = positions.get(child.id)!;
      childrenPositions.push(isLR ? (pos.y + pos.height / 2) : (pos.x + pos.width / 2));
      
      currentX += childDim.width + siblingSpacing;
    });

    // Compute parent position based on children center
    const childrenMin = Math.min(...childrenPositions);
    const childrenMax = Math.max(...childrenPositions);
    const childrenCenter = (childrenMin + childrenMax) / 2;

    if (isLR) {
      positions.set(node.id, {
        id: node.id,
        x,
        y: childrenCenter - currentHeight / 2,
        width: currentWidth,
        height: currentHeight
      });
    } else {
      positions.set(node.id, {
        id: node.id,
        x: childrenCenter - currentWidth / 2,
        y,
        width: currentWidth,
        height: currentHeight
      });
    }
  };

  // Run the layout algorithms for each root node
  let currentOffset = 0;
  roots.forEach((root) => {
    const rootDim = computeSubtreeDimensions(root);
    positionSubtree(root, currentOffset, 0, rootDim);
    currentOffset += rootDim.width + siblingSpacing * 2;
  });

  // 3. Format coordinates into React Flow standard Nodes & Edges
  const flowNodes = rawNodes
    .filter(n => !isHidden(n.id))
    .map(n => {
      const pos = positions.get(n.id) || { x: 0, y: 0, width: 280, height: 108 };
      return {
        id: n.id,
        type: 'orgNode',
        position: { x: pos.x, y: pos.y },
        data: {
          title: n.title,
          manager: n.manager,
          employeeCount: n.employeeCount,
          description: n.description,
          departmentType: n.departmentType,
          color: n.color,
          icon: n.icon,
          parentId: n.parentId,
          styleVariant: n.styleVariant,
          hasChildren: rawNodes.some(rn => rn.parentId === n.id),
          isCollapsed: collapsedNodeIds.has(n.id),
          width: pos.width,
          height: pos.height
        },
        dragHandle: '.node-drag-handle',
        style: { width: pos.width, height: pos.height }
      };
    });

  // Find the first root node to position the logo above it dynamically
  const mainRoot = roots[0];
  if (mainRoot) {
    const rootPos = positions.get(mainRoot.id);
    if (rootPos) {
      const isLR = direction === 'LR';
      const logoWidth = 160;
      const logoHeight = 48;
      
      const logoX = isLR 
        ? rootPos.x - logoWidth - 60 
        : rootPos.x + (getNodeWidth(mainRoot.styleVariant) - logoWidth) / 2;
        
      const logoY = isLR 
        ? rootPos.y + (getNodeHeight(mainRoot.styleVariant) - logoHeight) / 2 
        : rootPos.y - logoHeight - 50;

      flowNodes.push({
        id: 'logo-node',
        type: 'orgNode',
        position: { x: logoX, y: logoY },
        data: {
          title: 'ZPMC Lanka',
          manager: undefined,
          employeeCount: undefined,
          description: undefined,
          departmentType: undefined,
          color: undefined,
          icon: undefined,
          parentId: undefined,
          styleVariant: 'logo',
          hasChildren: false,
          isCollapsed: false,
          width: logoWidth,
          height: logoHeight
        },
        dragHandle: '.node-drag-handle',
        style: { width: logoWidth, height: logoHeight }
      });
    }
  }

  const flowEdges = rawNodes
    .filter(n => n.parentId && !isHidden(n.id) && !isHidden(n.parentId))
    .map(n => {
      const parent = rawNodes.find(pn => pn.id === n.parentId);
      const parentColor = parent?.color || '#1c3d70';
      const isDashed = n.styleVariant === 'team-header' || 
                       (n.styleVariant === 'stacked-item' && parent?.styleVariant !== 'stacked-item') ||
                       (parent?.departmentType === 'Finance');
      const isInvisible = n.styleVariant === 'stacked-item' && parent?.styleVariant === 'stacked-item';

      return {
        id: `e-${n.parentId}-${n.id}`,
        source: n.parentId!,
        target: n.id,
        type: 'smoothstep',
        animated: false,
        style: isInvisible 
          ? { opacity: 0, strokeWidth: 0, pointerEvents: 'none' }
          : { 
              strokeWidth: 2, 
              stroke: parentColor, 
              strokeDasharray: isDashed ? '5,5' : undefined 
            }
      };
    });

  return { nodes: flowNodes, edges: flowEdges };
}
