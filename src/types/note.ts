export interface StickyNote {
  id: string;
  title: string;
  category: 'Project ideas' | 'Meeting Notes' | 'Quick Note' | 'Urgent Memo';
  bullets: string[];
  color: 'yellow' | 'lavender' | 'green' | 'peach';
  timeAgo: string;
  createdAt: string;
}

