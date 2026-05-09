import { useState, useRef } from "react";
import { useLocation } from "wouter";
import { format } from "date-fns";
import { Mic, MicOff, Pause, Play, Square, AlertTriangle, CheckCircle2, Circle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { useSpeechRecognition } from "@/hooks/useSpeechRecognition";
import { useMeetings } from "@/hooks/useMeetings";
import { extractActionItems, generateSummary, formatDuration } from "@/lib/nlp";
import { generateId } from "@/lib/storage";
import type { Meeting } from "@/types";

export default function RecordPage() {
  const [, navigate] = useLocation();
  const [meetingTitle, setMeetingTitle] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const startTimeRef = useRef<number>(0);

  const {
    status,
    segments,
    interimText,
    error,
    isSupported,
    startRecording,
    stopRecording,
    pauseRecording,
    resumeRecording,
    elapsedMs,
  } = useSpeechRecognition();

  const { save } = useMeetings();

  const handleStart = () => {
    startTimeRef.current = Date.now();
    startRecording();
  };

  const handleStop = async () => {
    stopRecording();
    setIsSaving(true);

    const now = Date.now();
    const durationSeconds = Math.floor((now - startTimeRef.current) / 1000);
    const today = format(new Date(), "yyyy-MM-dd");
    const meetingId = generateId();
    const title = meetingTitle.trim() || `Meeting — ${format(new Date(), "h:mm a, MMM d")}`;

    const { summary, keyPoints } = generateSummary(segments);
    const actionItems = extractActionItems(segments, meetingId);

    const meeting: Meeting = {
      id: meetingId,
      title,
      date: today,
      startTime: startTimeRef.current,
      endTime: now,
      duration: durationSeconds,
      transcript: segments,
      summary,
      keyPoints,
      actionItems,
      notes: "",
      createdAt: now,
    };

    save(meeting);
    setIsSaving(false);
    navigate(`/meeting/${meetingId}`);
  };

  const isRecording = status === "recording";
  const isPaused = status === "paused";
  const hasStarted = isRecording || isPaused;
  const segmentsForMe = segments.filter((s) => s.isAddressedToMe && s.isFinal);

  if (!isSupported) {
    return (
      <div className="p-6 max-w-2xl mx-auto">
        <div className="bg-card border border-card-border rounded-xl p-8 text-center">
          <AlertTriangle className="h-12 w-12 text-amber-500 mx-auto mb-3" />
          <h2 className="text-lg font-semibold text-foreground mb-2">Browser Not Supported</h2>
          <p className="text-sm text-muted-foreground leading-relaxed">
            Speech recognition requires Chrome, Edge, or Safari. Firefox does not support the Web Speech API.
            Please open this app in Chrome or Edge for recording functionality.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="p-6 max-w-4xl mx-auto">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-foreground">Record Meeting</h1>
        <p className="text-muted-foreground text-sm mt-1">
          Your mic captures everything said. Action items addressed to you are highlighted automatically.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-5 gap-5">
        <div className="lg:col-span-3 space-y-4">
          <div className="bg-card border border-card-border rounded-xl p-5">
            {!hasStarted && (
              <div className="mb-4">
                <label className="text-xs font-medium text-muted-foreground mb-1.5 block">
                  Meeting Title (optional)
                </label>
                <input
                  type="text"
                  value={meetingTitle}
                  onChange={(e) => setMeetingTitle(e.target.value)}
                  placeholder={`Meeting — ${format(new Date(), "h:mm a, MMM d")}`}
                  className="w-full text-sm bg-background border border-input rounded-lg px-3 py-2 text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring"
                />
              </div>
            )}

            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-3">
                <RecordingIndicator status={status} />
                <div>
                  <p className="text-sm font-semibold text-foreground">
                    {status === "idle" && "Ready to record"}
                    {status === "recording" && "Recording..."}
                    {status === "paused" && "Paused"}
                    {status === "error" && "Error"}
                  </p>
                  {hasStarted && (
                    <p className="text-xs text-muted-foreground">{formatDuration(elapsedMs)}</p>
                  )}
                </div>
              </div>

              <div className="flex gap-2">
                {!hasStarted && (
                  <Button onClick={handleStart} className="gap-1.5">
                    <Mic className="h-4 w-4" />
                    Start Recording
                  </Button>
                )}
                {isRecording && (
                  <>
                    <Button variant="outline" onClick={pauseRecording} className="gap-1.5">
                      <Pause className="h-4 w-4" />
                      Pause
                    </Button>
                    <Button variant="destructive" onClick={handleStop} className="gap-1.5" disabled={isSaving}>
                      <Square className="h-3.5 w-3.5" />
                      Stop & Save
                    </Button>
                  </>
                )}
                {isPaused && (
                  <>
                    <Button onClick={resumeRecording} className="gap-1.5">
                      <Play className="h-4 w-4" />
                      Resume
                    </Button>
                    <Button variant="destructive" onClick={handleStop} className="gap-1.5" disabled={isSaving}>
                      <Square className="h-3.5 w-3.5" />
                      Stop & Save
                    </Button>
                  </>
                )}
              </div>
            </div>

            {error && (
              <div className="flex items-center gap-2 p-3 rounded-lg bg-destructive/10 border border-destructive/20 text-sm text-destructive">
                <AlertTriangle className="h-4 w-4 flex-shrink-0" />
                {error}
              </div>
            )}

            <div className="min-h-48 max-h-80 overflow-y-auto rounded-lg bg-muted/30 border border-border p-3 space-y-2">
              {segments.length === 0 && !interimText && (
                <p className="text-xs text-muted-foreground text-center py-8">
                  {hasStarted ? "Listening... start speaking" : "Transcript will appear here"}
                </p>
              )}
              {segments.filter((s) => s.isFinal).map((seg) => (
                <p
                  key={seg.id}
                  className={cn(
                    "text-sm leading-relaxed px-2 py-1 rounded",
                    seg.isAddressedToMe
                      ? "bg-primary/8 border-l-2 border-primary text-foreground"
                      : "text-foreground/80"
                  )}
                >
                  {seg.text}
                </p>
              ))}
              {interimText && (
                <p className="text-sm text-muted-foreground italic px-2">{interimText}</p>
              )}
            </div>

            {hasStarted && (
              <p className="text-[10px] text-muted-foreground mt-2">
                Blue highlighted text = addressed to you
              </p>
            )}
          </div>
        </div>

        <div className="lg:col-span-2 space-y-4">
          <div className="bg-card border border-card-border rounded-xl p-4">
            <h3 className="text-sm font-semibold text-foreground mb-3 flex items-center gap-2">
              <span className="h-2 w-2 rounded-full bg-primary inline-block" />
              Detected Action Items
              {segmentsForMe.length > 0 && (
                <span className="ml-auto text-xs bg-primary/10 text-primary px-1.5 py-0.5 rounded-full font-medium">
                  {segmentsForMe.length}
                </span>
              )}
            </h3>
            {segmentsForMe.length === 0 ? (
              <p className="text-xs text-muted-foreground">
                Items addressed to you will appear here as they're detected.
              </p>
            ) : (
              <div className="space-y-2">
                {segmentsForMe.map((seg) => (
                  <div key={seg.id} className="flex items-start gap-2 text-xs text-foreground bg-primary/5 rounded-lg p-2.5 border border-primary/10">
                    <Circle className="h-3.5 w-3.5 text-primary mt-0.5 flex-shrink-0" />
                    <span className="leading-snug">{seg.text}</span>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="bg-card border border-card-border rounded-xl p-4">
            <h3 className="text-sm font-semibold text-foreground mb-2">Stats</h3>
            <div className="space-y-2">
              <Stat label="Words captured" value={segments.filter(s => s.isFinal).reduce((acc, s) => acc + s.text.split(' ').length, 0).toString()} />
              <Stat label="Segments" value={segments.filter(s => s.isFinal).length.toString()} />
              <Stat label="Addressed to you" value={segmentsForMe.length.toString()} />
              {elapsedMs > 0 && <Stat label="Duration" value={formatDuration(elapsedMs)} />}
            </div>
          </div>

          <div className="bg-amber-50 border border-amber-200 rounded-xl p-3">
            <p className="text-xs text-amber-700 leading-relaxed">
              <strong>Tip:</strong> Works best in Chrome or Edge. Make sure microphone permissions are granted. All data is stored locally — nothing leaves your device.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

function RecordingIndicator({ status }: { status: string }) {
  return (
    <div className={cn(
      "h-9 w-9 rounded-full flex items-center justify-center flex-shrink-0",
      status === "recording" && "bg-red-500 animate-pulse",
      status === "paused" && "bg-amber-400",
      status === "idle" && "bg-muted",
      status === "error" && "bg-destructive/20"
    )}>
      {status === "recording" && <Mic className="h-4 w-4 text-white" />}
      {status === "paused" && <Pause className="h-4 w-4 text-white" />}
      {status === "idle" && <MicOff className="h-4 w-4 text-muted-foreground" />}
      {status === "error" && <AlertTriangle className="h-4 w-4 text-destructive" />}
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between text-xs">
      <span className="text-muted-foreground">{label}</span>
      <span className="font-semibold text-foreground">{value}</span>
    </div>
  );
}
