export interface TranscriptSegment {
  id: string;
  text: string;
  timestamp: number;
  isAddressedToMe: boolean;
  isFinal: boolean;
  speaker?: string;
}

export interface ActionItem {
  id: string;
  meetingId: string;
  text: string;
  completed: boolean;
  createdAt: number;
  speaker?: string;
}

export interface Meeting {
  id: string;
  title: string;
  date: string;
  startTime: number;
  endTime?: number;
  duration?: number;
  participants: string[];
  transcript: TranscriptSegment[];
  summary: string;
  keyPoints: string[];
  actionItems: ActionItem[];
  notes: string;
  createdAt: number;
}
