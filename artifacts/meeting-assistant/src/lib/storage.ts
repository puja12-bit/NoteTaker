import type { Meeting, ActionItem } from "@/types";

const MEETINGS_KEY = "ma_meetings";

function loadMeetings(): Meeting[] {
  try {
    const raw = localStorage.getItem(MEETINGS_KEY);
    return raw ? (JSON.parse(raw) as Meeting[]) : [];
  } catch {
    return [];
  }
}

function saveMeetings(meetings: Meeting[]): void {
  localStorage.setItem(MEETINGS_KEY, JSON.stringify(meetings));
}

export function getAllMeetings(): Meeting[] {
  return loadMeetings().sort((a, b) => b.startTime - a.startTime);
}

export function getMeeting(id: string): Meeting | undefined {
  return loadMeetings().find((m) => m.id === id);
}

export function saveMeeting(meeting: Meeting): void {
  const meetings = loadMeetings();
  const idx = meetings.findIndex((m) => m.id === meeting.id);
  if (idx >= 0) {
    meetings[idx] = meeting;
  } else {
    meetings.push(meeting);
  }
  saveMeetings(meetings);
}

export function deleteMeeting(id: string): void {
  const meetings = loadMeetings().filter((m) => m.id !== id);
  saveMeetings(meetings);
}

export function getMeetingsByDate(date: string): Meeting[] {
  return loadMeetings().filter((m) => m.date === date);
}

export function getDatesWithMeetings(): Set<string> {
  return new Set(loadMeetings().map((m) => m.date));
}

export function updateActionItem(meetingId: string, itemId: string, completed: boolean): void {
  const meetings = loadMeetings();
  const meeting = meetings.find((m) => m.id === meetingId);
  if (!meeting) return;
  const item = meeting.actionItems.find((i) => i.id === itemId);
  if (!item) return;
  item.completed = completed;
  saveMeetings(meetings);
}

export function updateMeetingNotes(meetingId: string, notes: string): void {
  const meetings = loadMeetings();
  const meeting = meetings.find((m) => m.id === meetingId);
  if (!meeting) return;
  meeting.notes = notes;
  saveMeetings(meetings);
}

export function generateId(): string {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}
