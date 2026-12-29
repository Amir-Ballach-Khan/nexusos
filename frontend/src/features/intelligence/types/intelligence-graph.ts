
export type IntelligenceNodeType =
  | "department"
  | "employee"
  | "project"
  | "task";

export type IntelligenceEdgeType =
  | "department_member"
  | "project_department"
  | "project_manager"
  | "task_project"
  | "task_assignee"
  | "task_dependency";

export interface IntelligenceGraphNodeData {
  description?: string | null;
  role?: string;
  department_id?: number | null;
  manager_id?: number | null;
  status?: string;
  priority?: string;
  due_date?: string | null;
  project_id?: number;
}

export interface IntelligenceGraphNode {
  id: string;
  type: IntelligenceNodeType;
  label: string;
  data: IntelligenceGraphNodeData;
}

export interface IntelligenceGraphEdge {
  id: string;
  source: string;
  target: string;
  type: IntelligenceEdgeType;
}

export interface IntelligenceGraphMetadata {
  departments: number;
  people: number;
  projects: number;
  tasks: number;
  assignments: number;
  dependencies: number;
  node_count: number;
  edge_count: number;
}

export interface IntelligenceGraph {
  scope: "admin" | "manager" | "employee";
  nodes: IntelligenceGraphNode[];
  edges: IntelligenceGraphEdge[];
  metadata: IntelligenceGraphMetadata;
}
