export interface OrgNode {
  id: string;
  title: string;
  manager?: string;
  employeeCount?: number;
  description?: string;
  departmentType?: string; // e.g. "Engineering", "HR & Administration", "HSE", "Finance", "Executive"
  color?: string; // Hex color code
  icon?: string; // Lucide icon identifier
  parentId?: string;
  styleVariant?: string; // e.g. "executive" | "department" | "sub-unit" | "team-header" | "stacked-item"
  children: OrgNode[];
}

export type OrgTheme = 'light' | 'dark' | 'glass';
export type ConnectorStyle = 'smoothstep' | 'straight' | 'step' | 'bezier';

export interface OrgSettings {
  companyName: string;
  logo?: string; // Base64 or URL
  theme: OrgTheme;
  connectorStyle: ConnectorStyle;
  connectorColor: string;
}

export type UserRole = 'Super Admin' | 'Admin' | 'Viewer';

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  role: UserRole;
}

export interface ActivityLogEntry {
  id: string;
  timestamp: string;
  message: string;
  user: string;
  role: UserRole;
}
