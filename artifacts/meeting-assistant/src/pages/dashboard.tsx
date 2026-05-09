import { useState, useMemo } from "react";
import { format, isSameDay, startOfMonth, endOfMonth, eachDayOfInterval, getDay, isToday, parseISO } from "date-fns";
import { Link } from "wouter";
import { CheckCircle2, Circle, ChevronLeft, ChevronRight, Clock, Mic, FileText } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { useMeetings } from "@/hooks/useMeetings";
import type { Meeting, ActionItem } from "@/types";
import { formatDuration } from "@/lib/nlp";

export default function Dashboard() {
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [viewMonth, setViewMonth] = useState(new Date());
  const { meetings, datesWithMeetings, toggleActionItem, refresh } = useMeetings();

  const selectedDateStr = format(selectedDate, "yyyy-MM-dd");
  const meetingsForDay = useMemo(
    () => meetings.filter((m) => m.date === selectedDateStr),
    [meetings, selectedDateStr]
  );

  const allActionItemsForDay = useMemo(
    () => meetingsForDay.flatMap((m) => m.actionItems.map((a) => ({ ...a, meetingTitle: m.title, meetingId: m.id }))),
    [meetingsForDay]
  );

  const pendingCount = allActionItemsForDay.filter((a) => !a.completed).length;
  const completedCount = allActionItemsForDay.filter((a) => a.completed).length;

  const calendarDays = useMemo(() => {
    const start = startOfMonth(viewMonth);
    const end = endOfMonth(viewMonth);
    const days = eachDayOfInterval({ start, end });
    const startPad = getDay(start);
    return { days, startPad };
  }, [viewMonth]);

  const prevMonth = () => setViewMonth((d) => new Date(d.getFullYear(), d.getMonth() - 1, 1));
  const nextMonth = () => setViewMonth((d) => new Date(d.getFullYear(), d.getMonth() + 1, 1));

  const handleToggle = (meetingId: string, itemId: string, completed: boolean) => {
    toggleActionItem(meetingId, itemId, completed);
  };

  const recentMeetings = meetings.slice(0, 5);

  return (
    <div className="p-6 max-w-6xl mx-auto">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-foreground">Dashboard</h1>
        <p className="text-muted-foreground text-sm mt-1">
          {format(new Date(), "EEEE, MMMM d, yyyy")}
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-1 space-y-4">
          <div className="bg-card border border-card-border rounded-xl p-4">
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-semibold text-sm text-foreground">{format(viewMonth, "MMMM yyyy")}</h2>
              <div className="flex gap-1">
                <button onClick={prevMonth} className="h-7 w-7 rounded-md hover:bg-accent flex items-center justify-center">
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <button onClick={nextMonth} className="h-7 w-7 rounded-md hover:bg-accent flex items-center justify-center">
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            </div>

            <div className="grid grid-cols-7 gap-0.5 mb-1">
              {["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"].map((d) => (
                <div key={d} className="text-[10px] font-medium text-muted-foreground text-center py-1">{d}</div>
              ))}
            </div>

            <div className="grid grid-cols-7 gap-0.5">
              {Array.from({ length: calendarDays.startPad }).map((_, i) => (
                <div key={`pad-${i}`} />
              ))}
              {calendarDays.days.map((day) => {
                const dateStr = format(day, "yyyy-MM-dd");
                const hasMeetings = datesWithMeetings.has(dateStr);
                const isSelected = isSameDay(day, selectedDate);
                const todayDay = isToday(day);

                return (
                  <button
                    key={dateStr}
                    onClick={() => setSelectedDate(day)}
                    className={cn(
                      "relative h-8 w-full rounded-md text-xs font-medium transition-colors flex flex-col items-center justify-center gap-0",
                      isSelected && "bg-primary text-primary-foreground",
                      !isSelected && todayDay && "ring-1 ring-primary text-primary",
                      !isSelected && !todayDay && "hover:bg-accent text-foreground"
                    )}
                  >
                    {day.getDate()}
                    {hasMeetings && (
                      <span className={cn(
                        "absolute bottom-0.5 h-1 w-1 rounded-full",
                        isSelected ? "bg-primary-foreground/70" : "bg-primary"
                      )} />
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="bg-card border border-card-border rounded-xl p-4">
            <h2 className="font-semibold text-sm text-foreground mb-3">Recent Meetings</h2>
            {recentMeetings.length === 0 ? (
              <p className="text-xs text-muted-foreground">No meetings yet. Start recording!</p>
            ) : (
              <div className="space-y-1">
                {recentMeetings.map((m) => (
                  <Link key={m.id} href={`/meeting/${m.id}`}>
                    <div className="flex items-center gap-2 p-2 rounded-lg hover:bg-accent cursor-pointer group">
                      <FileText className="h-3.5 w-3.5 text-muted-foreground flex-shrink-0" />
                      <div className="flex-1 min-w-0">
                        <p className="text-xs font-medium truncate text-foreground group-hover:text-primary">{m.title}</p>
                        <p className="text-[10px] text-muted-foreground">{format(parseISO(m.date), "MMM d")}</p>
                      </div>
                      {m.actionItems.filter((a) => !a.completed).length > 0 && (
                        <span className="text-[10px] bg-primary/10 text-primary rounded-full px-1.5 py-0.5 font-medium">
                          {m.actionItems.filter((a) => !a.completed).length}
                        </span>
                      )}
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="lg:col-span-2 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="font-semibold text-foreground">
                {isToday(selectedDate) ? "Today" : format(selectedDate, "EEEE, MMM d")}
              </h2>
              <p className="text-xs text-muted-foreground mt-0.5">
                {meetingsForDay.length} meeting{meetingsForDay.length !== 1 ? "s" : ""} &middot;{" "}
                {allActionItemsForDay.length} action item{allActionItemsForDay.length !== 1 ? "s" : ""}
              </p>
            </div>
            <Link href="/record">
              <Button size="sm" className="gap-1.5">
                <Mic className="h-3.5 w-3.5" />
                New Recording
              </Button>
            </Link>
          </div>

          {allActionItemsForDay.length > 0 && (
            <div className="bg-card border border-card-border rounded-xl p-4">
              <div className="flex items-center justify-between mb-3">
                <h3 className="font-semibold text-sm text-foreground">Action Items</h3>
                <div className="flex gap-2 text-xs text-muted-foreground">
                  {pendingCount > 0 && <span className="text-amber-600 font-medium">{pendingCount} pending</span>}
                  {completedCount > 0 && <span className="text-emerald-600 font-medium">{completedCount} done</span>}
                </div>
              </div>
              <div className="space-y-2">
                {allActionItemsForDay.map((item) => (
                  <ActionItemRow
                    key={item.id}
                    item={item}
                    meetingTitle={item.meetingTitle}
                    onToggle={(completed) => handleToggle(item.meetingId, item.id, completed)}
                  />
                ))}
              </div>
            </div>
          )}

          {meetingsForDay.length === 0 ? (
            <div className="bg-card border border-card-border rounded-xl p-8 text-center">
              <Mic className="h-10 w-10 text-muted-foreground/40 mx-auto mb-3" />
              <p className="text-sm font-medium text-foreground">No meetings on this day</p>
              <p className="text-xs text-muted-foreground mt-1">
                {isToday(selectedDate) ? "Start a new recording to capture today's meeting." : "No meetings were recorded on this day."}
              </p>
              {isToday(selectedDate) && (
                <Link href="/record">
                  <Button size="sm" className="mt-3 gap-1.5">
                    <Mic className="h-3.5 w-3.5" />
                    Start Recording
                  </Button>
                </Link>
              )}
            </div>
          ) : (
            <div className="space-y-3">
              {meetingsForDay.map((meeting) => (
                <MeetingCard key={meeting.id} meeting={meeting} />
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function ActionItemRow({
  item,
  meetingTitle,
  onToggle,
}: {
  item: ActionItem & { meetingId: string };
  meetingTitle: string;
  onToggle: (completed: boolean) => void;
}) {
  return (
    <div
      className={cn(
        "flex items-start gap-3 p-2.5 rounded-lg border transition-colors",
        item.completed
          ? "bg-muted/30 border-border/40"
          : "bg-background border-border hover:border-primary/30"
      )}
    >
      <button
        onClick={() => onToggle(!item.completed)}
        className="mt-0.5 flex-shrink-0"
      >
        {item.completed ? (
          <CheckCircle2 className="h-4 w-4 text-emerald-500" />
        ) : (
          <Circle className="h-4 w-4 text-muted-foreground hover:text-primary" />
        )}
      </button>
      <div className="flex-1 min-w-0">
        <p className={cn("text-sm leading-snug", item.completed && "line-through text-muted-foreground")}>
          {item.text}
        </p>
        <p className="text-[10px] text-muted-foreground mt-0.5">{meetingTitle}</p>
      </div>
    </div>
  );
}

function MeetingCard({ meeting }: { meeting: Meeting }) {
  const pending = meeting.actionItems.filter((a) => !a.completed).length;
  const duration = meeting.duration ? formatDuration(meeting.duration * 1000) : null;

  return (
    <Link href={`/meeting/${meeting.id}`}>
      <div className="bg-card border border-card-border rounded-xl p-4 hover:border-primary/40 transition-colors cursor-pointer group">
        <div className="flex items-start justify-between gap-2">
          <div className="flex-1 min-w-0">
            <h3 className="font-medium text-sm text-foreground group-hover:text-primary transition-colors">{meeting.title}</h3>
            {meeting.summary && (
              <p className="text-xs text-muted-foreground mt-1 line-clamp-2 leading-relaxed">{meeting.summary}</p>
            )}
          </div>
          <div className="flex-shrink-0 flex flex-col items-end gap-1">
            {duration && (
              <div className="flex items-center gap-1 text-[10px] text-muted-foreground">
                <Clock className="h-3 w-3" />
                {duration}
              </div>
            )}
            {pending > 0 && (
              <span className="text-[10px] bg-amber-50 text-amber-600 border border-amber-200 rounded-full px-1.5 py-0.5 font-medium">
                {pending} action{pending !== 1 ? "s" : ""}
              </span>
            )}
          </div>
        </div>
        {meeting.keyPoints.length > 0 && (
          <div className="mt-2 flex flex-wrap gap-1">
            {meeting.keyPoints.slice(0, 3).map((kp, i) => (
              <span key={i} className="text-[10px] bg-muted text-muted-foreground rounded px-1.5 py-0.5 line-clamp-1 max-w-[180px] truncate">
                {kp}
              </span>
            ))}
          </div>
        )}
      </div>
    </Link>
  );
}
