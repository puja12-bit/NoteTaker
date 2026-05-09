import { useState, useEffect, useRef } from "react";
import { useParams, useLocation } from "wouter";
import { format, parseISO } from "date-fns";
import { CheckCircle2, Circle, Clock, Trash2, ChevronLeft, Highlighter, Users, X, Plus, ChevronDown } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { useMeetings } from "@/hooks/useMeetings";
import { formatDuration } from "@/lib/nlp";
import { speakerColor, speakerInitials } from "@/lib/speakers";
import type { Meeting, ActionItem, TranscriptSegment } from "@/types";

export default function MeetingDetail() {
  const { id } = useParams<{ id: string }>();
  const [, navigate] = useLocation();
  const { getById, toggleActionItem, saveNotes, saveParticipants, saveSpeaker, remove } = useMeetings();
  const [meeting, setMeeting] = useState<Meeting | undefined>(undefined);
  const [notes, setNotes] = useState("");
  const [activeTab, setActiveTab] = useState<"summary" | "transcript" | "notes">("summary");
  const [notesSaved, setNotesSaved] = useState(false);
  const [participantInput, setParticipantInput] = useState("");
  const [editingParticipants, setEditingParticipants] = useState(false);

  const reload = () => {
    const m = getById(id);
    setMeeting(m);
    return m;
  };

  useEffect(() => {
    const m = reload();
    if (m) setNotes(m.notes || "");
  }, [id]);

  const handleToggle = (itemId: string, completed: boolean) => {
    toggleActionItem(id, itemId, completed);
    reload();
  };

  const handleSaveNotes = () => {
    saveNotes(id, notes);
    setNotesSaved(true);
    setTimeout(() => setNotesSaved(false), 2000);
  };

  const handleDelete = () => {
    if (confirm("Delete this meeting? This cannot be undone.")) {
      remove(id);
      navigate("/");
    }
  };

  const addParticipant = () => {
    const name = participantInput.trim();
    if (!name || !meeting) return;
    if (meeting.participants.includes(name)) { setParticipantInput(""); return; }
    const next = [...meeting.participants, name];
    saveParticipants(id, next);
    setParticipantInput("");
    reload();
  };

  const removeParticipant = (name: string) => {
    if (!meeting) return;
    saveParticipants(id, meeting.participants.filter((p) => p !== name));
    reload();
  };

  const handleSpeakerTag = (segmentId: string, speaker: string) => {
    saveSpeaker(id, segmentId, speaker);
    reload();
  };

  if (!meeting) {
    return (
      <div className="p-6">
        <p className="text-muted-foreground">Meeting not found.</p>
        <button onClick={() => navigate("/")} className="text-primary text-sm hover:underline mt-2">
          Back to Dashboard
        </button>
      </div>
    );
  }

  const pendingItems = meeting.actionItems.filter((a) => !a.completed);
  const completedItems = meeting.actionItems.filter((a) => a.completed);
  const duration = meeting.duration ? formatDuration(meeting.duration * 1000) : null;

  return (
    <div className="p-6 max-w-5xl mx-auto">
      <div className="mb-5">
        <button
          onClick={() => navigate("/")}
          className="flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground mb-3 transition-colors"
        >
          <ChevronLeft className="h-3.5 w-3.5" />
          Back to Dashboard
        </button>

        <div className="flex items-start justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-foreground">{meeting.title}</h1>
            <div className="flex items-center gap-3 mt-1.5 text-xs text-muted-foreground flex-wrap">
              <span>{format(parseISO(meeting.date), "EEEE, MMMM d, yyyy")}</span>
              {duration && (
                <span className="flex items-center gap-1">
                  <Clock className="h-3 w-3" />
                  {duration}
                </span>
              )}
              <span>{meeting.transcript.filter((s) => s.isFinal).length} segments</span>
            </div>
            {meeting.participants.length > 0 && (
              <div className="flex flex-wrap gap-1.5 mt-2">
                {meeting.participants.map((name) => (
                  <span
                    key={name}
                    className={cn(
                      "inline-flex items-center gap-1 text-[10px] px-2 py-0.5 rounded-full border font-medium",
                      speakerColor(name, meeting.participants)
                    )}
                  >
                    <span className="font-bold">{speakerInitials(name)}</span>
                    {name}
                  </span>
                ))}
              </div>
            )}
          </div>
          <Button variant="outline" size="sm" onClick={handleDelete} className="text-destructive hover:text-destructive gap-1.5 flex-shrink-0">
            <Trash2 className="h-3.5 w-3.5" />
            Delete
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <div className="lg:col-span-1 space-y-4">
          <div className="bg-card border border-card-border rounded-xl p-4">
            <div className="flex items-center justify-between mb-3">
              <h2 className="font-semibold text-sm text-foreground flex items-center gap-1.5">
                <Users className="h-3.5 w-3.5 text-muted-foreground" />
                Participants
              </h2>
              <button
                onClick={() => setEditingParticipants((v) => !v)}
                className="text-[10px] text-primary hover:underline"
              >
                {editingParticipants ? "Done" : "Edit"}
              </button>
            </div>

            {meeting.participants.length === 0 && !editingParticipants ? (
              <button
                onClick={() => setEditingParticipants(true)}
                className="text-xs text-muted-foreground hover:text-primary flex items-center gap-1"
              >
                <Plus className="h-3 w-3" />
                Add participants
              </button>
            ) : (
              <div className="space-y-1.5">
                {meeting.participants.map((name) => (
                  <div key={name} className="flex items-center justify-between gap-2">
                    <span
                      className={cn(
                        "inline-flex items-center gap-1.5 text-xs px-2 py-0.5 rounded-full border font-medium",
                        speakerColor(name, meeting.participants)
                      )}
                    >
                      <span className="w-4 h-4 rounded-full bg-current/10 flex items-center justify-center text-[8px] font-bold">
                        {speakerInitials(name)}
                      </span>
                      {name}
                    </span>
                    {editingParticipants && (
                      <button onClick={() => removeParticipant(name)} className="text-muted-foreground hover:text-destructive">
                        <X className="h-3 w-3" />
                      </button>
                    )}
                  </div>
                ))}
                {editingParticipants && (
                  <div className="flex gap-1.5 mt-2">
                    <input
                      type="text"
                      value={participantInput}
                      onChange={(e) => setParticipantInput(e.target.value)}
                      onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); addParticipant(); } }}
                      placeholder="Add name..."
                      className="flex-1 text-xs bg-background border border-input rounded-md px-2 py-1 text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-ring"
                    />
                    <button
                      onClick={addParticipant}
                      disabled={!participantInput.trim()}
                      className="text-xs text-primary hover:underline disabled:opacity-40"
                    >
                      Add
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>

          <div className="bg-card border border-card-border rounded-xl p-4">
            <div className="flex items-center justify-between mb-3">
              <h2 className="font-semibold text-sm text-foreground">Action Items</h2>
              <div className="flex gap-1.5 text-[10px]">
                {pendingItems.length > 0 && (
                  <span className="bg-amber-50 text-amber-600 border border-amber-200 rounded-full px-1.5 py-0.5 font-medium">
                    {pendingItems.length} pending
                  </span>
                )}
                {completedItems.length > 0 && (
                  <span className="bg-emerald-50 text-emerald-600 border border-emerald-200 rounded-full px-1.5 py-0.5 font-medium">
                    {completedItems.length} done
                  </span>
                )}
              </div>
            </div>

            {meeting.actionItems.length === 0 ? (
              <p className="text-xs text-muted-foreground">No action items detected for this meeting.</p>
            ) : (
              <div className="space-y-2">
                {meeting.actionItems.map((item) => (
                  <ActionItemRow
                    key={item.id}
                    item={item}
                    participants={meeting.participants}
                    onToggle={(c) => handleToggle(item.id, c)}
                  />
                ))}
              </div>
            )}
          </div>

          {meeting.keyPoints.length > 0 && (
            <div className="bg-card border border-card-border rounded-xl p-4">
              <h2 className="font-semibold text-sm text-foreground mb-3">Key Points</h2>
              <ul className="space-y-2">
                {meeting.keyPoints.map((kp, i) => (
                  <li key={i} className="flex items-start gap-2 text-xs text-foreground/80 leading-relaxed">
                    <span className="h-1.5 w-1.5 rounded-full bg-primary mt-1.5 flex-shrink-0" />
                    {kp}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>

        <div className="lg:col-span-2">
          <div className="bg-card border border-card-border rounded-xl overflow-hidden">
            <div className="flex border-b border-border">
              {(["summary", "transcript", "notes"] as const).map((tab) => (
                <button
                  key={tab}
                  onClick={() => setActiveTab(tab)}
                  className={cn(
                    "flex-1 py-3 text-xs font-medium capitalize transition-colors",
                    activeTab === tab
                      ? "text-primary border-b-2 border-primary -mb-px bg-primary/5"
                      : "text-muted-foreground hover:text-foreground"
                  )}
                >
                  {tab}
                </button>
              ))}
            </div>

            <div className="p-4">
              {activeTab === "summary" && (
                <div className="space-y-5">
                  <div>
                    <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-2">Summary</h3>
                    {meeting.summary ? (
                      <p className="text-sm text-foreground leading-relaxed">{meeting.summary}</p>
                    ) : (
                      <p className="text-sm text-muted-foreground italic">No summary generated.</p>
                    )}
                  </div>
                  {meeting.participants.length > 0 && (
                    <div>
                      <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-2">Attendees</h3>
                      <div className="flex flex-wrap gap-1.5">
                        {meeting.participants.map((name) => (
                          <span
                            key={name}
                            className={cn(
                              "inline-flex items-center gap-1 text-xs px-2.5 py-1 rounded-full border font-medium",
                              speakerColor(name, meeting.participants)
                            )}
                          >
                            {name}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {activeTab === "transcript" && (
                <div className="space-y-1.5 max-h-[520px] overflow-y-auto pr-1">
                  {meeting.participants.length > 0 && (
                    <p className="text-[10px] text-muted-foreground mb-3 sticky top-0 bg-card py-1">
                      Click the speaker badge on any line to assign who said it.
                    </p>
                  )}
                  {meeting.transcript.filter((s) => s.isFinal).length === 0 ? (
                    <p className="text-sm text-muted-foreground italic">No transcript available.</p>
                  ) : (
                    meeting.transcript
                      .filter((s) => s.isFinal)
                      .map((seg) => (
                        <TranscriptRow
                          key={seg.id}
                          seg={seg}
                          participants={meeting.participants}
                          onSpeaker={(speaker) => handleSpeakerTag(seg.id, speaker)}
                        />
                      ))
                  )}
                </div>
              )}

              {activeTab === "notes" && (
                <div className="space-y-3">
                  <p className="text-xs text-muted-foreground">Personal notes — stored locally on your device.</p>
                  <textarea
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="Add your personal notes, thoughts, or follow-ups here..."
                    className="w-full h-64 text-sm bg-background border border-input rounded-lg px-3 py-2.5 text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring resize-none leading-relaxed"
                  />
                  <div className="flex items-center justify-between">
                    <Button size="sm" onClick={handleSaveNotes}>
                      {notesSaved ? "Saved!" : "Save Notes"}
                    </Button>
                    {notesSaved && (
                      <span className="text-xs text-emerald-600 flex items-center gap-1">
                        <CheckCircle2 className="h-3 w-3" />
                        Saved locally
                      </span>
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function TranscriptRow({
  seg,
  participants,
  onSpeaker,
}: {
  seg: TranscriptSegment;
  participants: string[];
  onSpeaker: (speaker: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const handler = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, [open]);

  return (
    <div
      className={cn(
        "group text-sm leading-relaxed px-3 py-2 rounded-lg border transition-colors",
        seg.isAddressedToMe
          ? "bg-primary/8 border-primary/20 text-foreground"
          : "bg-transparent border-transparent hover:border-border text-foreground/80"
      )}
    >
      <div className="flex items-start gap-2">
        <div className="flex-1">
          {seg.isAddressedToMe && (
            <Highlighter className="h-3 w-3 text-primary inline mr-1.5 -mt-0.5" />
          )}
          {seg.text}
        </div>
        <div className="flex items-center gap-1.5 flex-shrink-0 relative" ref={ref}>
          {seg.speaker ? (
            <button
              onClick={() => participants.length > 0 && setOpen((v) => !v)}
              className={cn(
                "text-[10px] px-1.5 py-0.5 rounded-full border font-medium flex items-center gap-0.5",
                speakerColor(seg.speaker, participants)
              )}
            >
              {seg.speaker}
              {participants.length > 0 && <ChevronDown className="h-2.5 w-2.5" />}
            </button>
          ) : participants.length > 0 ? (
            <button
              onClick={() => setOpen((v) => !v)}
              className="opacity-0 group-hover:opacity-100 transition-opacity text-[10px] text-muted-foreground hover:text-foreground border border-dashed border-border rounded-full px-1.5 py-0.5 flex items-center gap-0.5"
            >
              <Users className="h-2.5 w-2.5" />
              Who?
            </button>
          ) : null}

          {open && (
            <div className="absolute right-0 top-6 z-20 bg-popover border border-popover-border rounded-lg shadow-md py-1 min-w-28">
              {participants.map((name) => (
                <button
                  key={name}
                  onClick={() => { onSpeaker(name); setOpen(false); }}
                  className={cn(
                    "w-full text-left text-xs px-3 py-1.5 hover:bg-accent flex items-center gap-2",
                    seg.speaker === name && "font-semibold"
                  )}
                >
                  <span className={cn(
                    "h-4 w-4 rounded-full flex items-center justify-center text-[8px] border font-bold flex-shrink-0",
                    speakerColor(name, participants)
                  )}>
                    {speakerInitials(name)}
                  </span>
                  {name}
                </button>
              ))}
              {seg.speaker && (
                <>
                  <div className="border-t border-border my-1" />
                  <button
                    onClick={() => { onSpeaker(""); setOpen(false); }}
                    className="w-full text-left text-xs px-3 py-1.5 hover:bg-accent text-muted-foreground"
                  >
                    Clear speaker
                  </button>
                </>
              )}
            </div>
          )}
        </div>
      </div>
      <p className="text-[10px] text-muted-foreground mt-0.5 ml-0">{formatDuration(seg.timestamp)}</p>
    </div>
  );
}

function ActionItemRow({
  item,
  participants,
  onToggle,
}: {
  item: ActionItem;
  participants: string[];
  onToggle: (completed: boolean) => void;
}) {
  return (
    <div
      className={cn(
        "flex items-start gap-2.5 p-2.5 rounded-lg border transition-colors",
        item.completed
          ? "bg-muted/30 border-border/40"
          : "bg-background border-border hover:border-primary/30"
      )}
    >
      <button onClick={() => onToggle(!item.completed)} className="mt-0.5 flex-shrink-0">
        {item.completed ? (
          <CheckCircle2 className="h-4 w-4 text-emerald-500" />
        ) : (
          <Circle className="h-4 w-4 text-muted-foreground hover:text-primary transition-colors" />
        )}
      </button>
      <div className="flex-1 min-w-0">
        <p className={cn("text-xs leading-snug", item.completed && "line-through text-muted-foreground")}>
          {item.text}
        </p>
        {item.speaker && (
          <span className={cn(
            "inline-flex mt-1 text-[10px] px-1.5 py-0.5 rounded-full border font-medium",
            speakerColor(item.speaker, participants)
          )}>
            {item.speaker}
          </span>
        )}
      </div>
    </div>
  );
}
