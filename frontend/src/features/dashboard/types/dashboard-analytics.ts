export interface DashboardAnalytics {
  scope: "admin" | "manager" | "employee";

  projects: {
    total: number;
    active: number;
    planned: number;
    on_hold: number;
    completed: number;
    archived: number;
  };

  tasks: {
    total: number;
    completed: number;
    open: number;
    in_progress: number;
    in_review: number;
    overdue: number;
    completion_rate: number;
  };

  workforce: {
    active_people: number;
  };

  approvals: {
    pending_reviews: number;
  };
}