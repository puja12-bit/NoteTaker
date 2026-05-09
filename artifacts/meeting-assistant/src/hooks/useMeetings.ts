import { useState, useCallback, useEffect } from "react";
import type { Meeting } from "@/types";
import {
  getAllMeetings,
  getMeeting,
  saveMeeting,
  deleteMeeting,
  getMeetingsByDate,
  getDatesWithMeetings,
  updateActionItem,
  updateMeetingNotes,
  updateMeetingParticipants,
  updateSegmentSpeaker,
} from "@/lib/storage";

export function useMeetings() {
  const [meetings, setMeetings] = useState<Meeting[]>([]);
  const [datesWithMeetings, setDatesWithMeetings] = useState<Set<string>>(new Set());

  const refresh = useCallback(() => {
    setMeetings(getAllMeetings());
    setDatesWithMeetings(getDatesWithMeetings());
  }, []);

  useEffect(() => {
    refresh();
    const onStorage = (e: StorageEvent) => {
      if (e.key === "ma_meetings") refresh();
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, [refresh]);

  const save = useCallback((meeting: Meeting) => {
    saveMeeting(meeting);
    refresh();
  }, [refresh]);

  const remove = useCallback((id: string) => {
    deleteMeeting(id);
    refresh();
  }, [refresh]);

  const getByDate = useCallback((date: string): Meeting[] => {
    return getMeetingsByDate(date);
  }, []);

  const getById = useCallback((id: string): Meeting | undefined => {
    return getMeeting(id);
  }, []);

  const toggleActionItem = useCallback(
    (meetingId: string, itemId: string, completed: boolean) => {
      updateActionItem(meetingId, itemId, completed);
      refresh();
    },
    [refresh]
  );

  const saveNotes = useCallback((meetingId: string, notes: string) => {
    updateMeetingNotes(meetingId, notes);
    refresh();
  }, [refresh]);

  const saveParticipants = useCallback((meetingId: string, participants: string[]) => {
    updateMeetingParticipants(meetingId, participants);
    refresh();
  }, [refresh]);

  const saveSpeaker = useCallback((meetingId: string, segmentId: string, speaker: string) => {
    updateSegmentSpeaker(meetingId, segmentId, speaker);
    refresh();
  }, [refresh]);

  return {
    meetings,
    datesWithMeetings,
    save,
    remove,
    getByDate,
    getById,
    toggleActionItem,
    saveNotes,
    saveParticipants,
    saveSpeaker,
    refresh,
  };
}
