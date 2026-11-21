export type Locale = "en" | "ar";

export type User = {
  id: string;
  name: string;
  email: string;
  locale: Locale;
  createdAt: string;
  updatedAt: string;
};

export type Attachment = {
  id: string;
  noteId: string;
  filename: string;
  mimeType: string;
  sizeBytes: number;
  createdAt: string;
  url: string;
};

export type Note = {
  id: string;
  title: string;
  contentHtml: string;
  category: string;
  tags: string[];
  pinned: boolean;
  favorite: boolean;
  archived: boolean;
  createdAt: string;
  updatedAt: string;
  attachments: Attachment[];
};

export type TaskPriority = "low" | "medium" | "high";

export type Task = {
  id: string;
  title: string;
  description: string;
  priority: TaskPriority;
  dueDate: string | null;
  completed: boolean;
  completedAt: string | null;
  category: string;
  goalId: string | null;
  goalTitle?: string | null;
  createdAt: string;
  updatedAt: string;
};

export type GoalStatus = "active" | "paused" | "completed";

export type Milestone = {
  id: string;
  goalId: string;
  title: string;
  completed: boolean;
  sortOrder: number;
  createdAt: string;
};

export type Goal = {
  id: string;
  title: string;
  description: string;
  deadline: string | null;
  progress: number;
  status: GoalStatus;
  category: string;
  favorite: boolean;
  createdAt: string;
  updatedAt: string;
  milestones: Milestone[];
  taskCount: number;
  completedTaskCount: number;
};

export type JournalMood =
  | "joyful"
  | "grateful"
  | "calm"
  | "neutral"
  | "low"
  | "stressed";

export type JournalEntry = {
  id: string;
  entryDate: string;
  title: string;
  contentHtml: string;
  mood: JournalMood | null;
  createdAt: string;
  updatedAt: string;
};

export type Idea = {
  id: string;
  title: string;
  content: string;
  category: string;
  tags: string[];
  favorite: boolean;
  createdAt: string;
  updatedAt: string;
};

export type EventColor = "gold" | "emerald" | "ruby" | "sapphire" | "ivory";

export type CalendarEvent = {
  id: string;
  title: string;
  description: string;
  startsAt: string;
  endsAt: string;
  allDay: boolean;
  color: EventColor;
  reminderMinutes: number | null;
  taskId: string | null;
  goalId: string | null;
  taskTitle?: string | null;
  goalTitle?: string | null;
  createdAt: string;
  updatedAt: string;
};

export type VaultEntry = {
  id: string;
  title: string;
  username: string;
  url: string;
  category: string;
  favorite: boolean;
  createdAt: string;
  updatedAt: string;
};

export type Settings = {
  locale: Locale;
  notificationsEnabled: boolean;
  browserNotifications: boolean;
  reminderMinutes: number;
  weekStartsOn: number;
};

export type SearchResultType =
  | "note"
  | "task"
  | "journal"
  | "goal"
  | "idea"
  | "event"
  | "vault";

export type SearchResult = {
  type: SearchResultType;
  id: string;
  title: string;
  subtitle: string;
  href: string;
};

export type NotificationKind =
  | "task_overdue"
  | "task_today"
  | "event_soon"
  | "goal_deadline";

export type AppNotification = {
  id: string;
  kind: NotificationKind;
  title: string;
  detail: string;
  href: string;
  at: string;
  urgent: boolean;
};

export type ApiErrorPayload = {
  error: string;
  code: string;
  fields?: Record<string, string>;
};

export type DashboardData = {
  stats: {
    notes: number;
    activeTasks: number;
    completedTasks: number;
    journalStreak: number;
    activeGoals: number;
    vaultEntries: number;
    favoriteNotes: number;
  };
  recentNotes: Note[];
  todayTasks: Task[];
  overdueTasks: Task[];
  upcomingEvents: CalendarEvent[];
  goals: Goal[];
  todayJournal: JournalEntry | null;
  weekProgress: {
    completed: number;
    total: number;
  };
};
