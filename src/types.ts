export type UserRole = 'lawyer' | 'client';

export interface UserProfile {
  uid: string;
  email: string;
  displayName: string;
  role: UserRole;
  createdAt: any;
}

export interface Case {
  caseId: string;
  title: string;
  caseNumber: string;
  description?: string;
  courtName?: string;
  judgeName?: string;
  advocateName?: string;
  clientName?: string;
  lawyerId: string;
  clientId?: string;
  status: 'active' | 'closed' | 'pending' | 'adjourned' | 'scheduled';
  notes?: string;
  createdAt: any;
  updatedAt: any;
}

export interface Hearing {
  hearingId: string;
  caseId: string;
  date: any;
  description?: string;
  courtRoom?: string;
  judgeName?: string;
  status: 'scheduled' | 'adjourned' | 'completed' | 'pending';
  createdAt: any;
  updatedAt: any;
}

export interface Notification {
  notificationId: string;
  userId: string;
  caseId?: string;
  title: string;
  message: string;
  read: boolean;
  type: 'hearing_reminder' | 'case_update';
  timestamp: any;
}
