import type React from 'react';

export type PlacementStatus = 'planned' | 'planted' | 'ready' | 'harvested';

export interface StatusStyle {
  border: string;
  borderActive: string;
  borderColor: string;
  bgClass: string;
  label: string;
}

/**
 * Status styles using grouped outlines as secondary indicator.
 * Primary cell color (background) represents crop type.
 * Border color represents lifecycle status - only shown on group edges.
 */
export const statusStyles: Record<PlacementStatus, StatusStyle> = {
  planned: {
    border: 'border-transparent',
    borderActive: 'border-transparent',
    borderColor: 'transparent',
    bgClass: 'bg-green-500',
    label: 'Planned',
  },
  planted: {
    border: 'border-emerald-500',
    borderActive: 'border-emerald-600',
    borderColor: '#34d399', // emerald-400
    bgClass: 'bg-green-500',
    label: 'Planted',
  },
  ready: {
    border: 'border-amber-500',
    borderActive: 'border-amber-600',
    borderColor: '#fbbf24', // amber-400
    bgClass: 'bg-green-500',
    label: 'Ready',
  },
  harvested: {
    border: 'border-purple-500',
    borderActive: 'border-purple-600',
    borderColor: '#a855f7', // purple-500
    bgClass: 'bg-green-500',
    label: 'Harvested',
  },
};

export const getStatusStyle = (status?: PlacementStatus | null): StatusStyle => {
  return statusStyles[status ?? 'planned'];
};

/**
 * Get border class string for a cell based on status.
 * Returns a 2px solid border on all sides.
 */
export const getStatusBorderClass = (status?: PlacementStatus | null): string => {
  const style = getStatusStyle(status);
  return `border-2 ${style.border}`;
};

/**
 * Edge detection for grouped outlines.
 * Returns which edges need a border (edges adjacent to different status or empty cells).
 */
export interface EdgeBorders {
  top: boolean;
  right: boolean;
  bottom: boolean;
  left: boolean;
}

export function getEdgeBorders(
  getStatusAt: (row: number, col: number) => PlacementStatus | null,
  row: number,
  col: number,
  status: PlacementStatus | null
): EdgeBorders {
  return {
    top: getStatusAt(row - 1, col) !== status,
    right: getStatusAt(row, col + 1) !== status,
    bottom: getStatusAt(row + 1, col) !== status,
    left: getStatusAt(row, col - 1) !== status,
  };
}

/**
 * Generate inline style object for grouped border rendering.
 * Only draws borders on edges where adjacent cell has different status.
 */
export function getGroupedBorderStyle(
  edges: EdgeBorders,
  borderColor: string,
  borderWidth: number = 3
): React.CSSProperties {
  return {
    borderTop: edges.top ? `${borderWidth}px solid ${borderColor}` : 'none',
    borderRight: edges.right ? `${borderWidth}px solid ${borderColor}` : 'none',
    borderBottom: edges.bottom ? `${borderWidth}px solid ${borderColor}` : 'none',
    borderLeft: edges.left ? `${borderWidth}px solid ${borderColor}` : 'none',
    // Round corners only where two adjacent edges meet (actual group corners)
    borderTopLeftRadius: edges.top && edges.left ? '4px' : '0',
    borderTopRightRadius: edges.top && edges.right ? '4px' : '0',
    borderBottomLeftRadius: edges.bottom && edges.left ? '4px' : '0',
    borderBottomRightRadius: edges.bottom && edges.right ? '4px' : '0',
  };
}

/**
 * Inside elbow detection for grouped outlines.
 * An inside elbow occurs when two adjacent cells are same status,
 * but the diagonal cell between them is different (creating a concave corner).
 */
export interface InsideElbows {
  topLeft: boolean;
  topRight: boolean;
  bottomLeft: boolean;
  bottomRight: boolean;
}

export function getInsideElbows(
  getStatusAt: (row: number, col: number) => PlacementStatus | null,
  row: number,
  col: number,
  status: PlacementStatus | null
): InsideElbows {
  // Inside elbow exists when:
  // - Both adjacent orthogonal neighbors are SAME status (no border on those edges)
  // - But the diagonal neighbor is DIFFERENT status
  const top = getStatusAt(row - 1, col);
  const bottom = getStatusAt(row + 1, col);
  const left = getStatusAt(row, col - 1);
  const right = getStatusAt(row, col + 1);
  const topLeft = getStatusAt(row - 1, col - 1);
  const topRight = getStatusAt(row - 1, col + 1);
  const bottomLeft = getStatusAt(row + 1, col - 1);
  const bottomRight = getStatusAt(row + 1, col + 1);

  return {
    // Top-left inside elbow: top and left are same, but top-left diagonal is different
    topLeft: top === status && left === status && topLeft !== status,
    // Top-right inside elbow: top and right are same, but top-right diagonal is different
    topRight: top === status && right === status && topRight !== status,
    // Bottom-left inside elbow: bottom and left are same, but bottom-left diagonal is different
    bottomLeft: bottom === status && left === status && bottomLeft !== status,
    // Bottom-right inside elbow: bottom and right are same, but bottom-right diagonal is different
    bottomRight: bottom === status && right === status && bottomRight !== status,
  };
}
