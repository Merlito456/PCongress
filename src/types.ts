export interface BillSection {
  id: number;
  bill_id: number;
  section_number: string;
  title: string;
  content: string;
  support_count: number;
  oppose_count: number;
}

export interface Bill {
  id: number;
  title: string;
  summary: string;
  full_text: string;
  ai_summary?: string;
  key_points?: string;
  impact?: string;
  category: string;
  author: string;
  created_at: string;
  support_count: number;
  oppose_count: number;
  comment_count?: number;
  comments?: Comment[];
  sections?: BillSection[];
}

export interface Comment {
  id: number;
  bill_id: number;
  section_id?: number;
  parent_id?: number;
  user_id: string;
  username: string;
  content: string;
  created_at: string;
}

export interface User {
  id: number;
  username: string;
  email: string;
  role: 'citizen' | 'admin';
}
