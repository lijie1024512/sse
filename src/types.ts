export interface SSEEvent {
  event: string;
  data: any;
  timestamp?: number;
}

export interface ChainEvent {
  event: string;
  name?: string;
  data?: any;
  metadata?: {
    run_id?: string;
    session_id?: string;
    created_time?: string;
    node_name?: string;
    node_type?: string;
    [key: string]: any;
  };
}

export interface WorkflowNode {
  id: string;
  type: string;
  label?: string;
  data?: any;
}

export interface WorkflowEdge {
  source: string;
  target: string;
  label?: string;
}

export interface DSLStructure {
  nodes: WorkflowNode[];
  edges: WorkflowEdge[];
  messages?: any[];
}
