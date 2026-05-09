import { useState } from "react";
import { Link } from "wouter";
import { format, parseISO } from "date-fns";
import { FileText, Clock, CheckCircle2, Search, Trash2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { useMeetings } from "@/hooks/useMeetings";
import { formatDuration } from "@/lib/nlp";

export default function MeetingsList() {
  const { meetings, remove } = useMeetings();
  const [search, setSearch] = useState("");

  const filtered = meetings.filter(
    (m) =>
      m.title.toLowerCase().includes(search.toLowerCase()) ||
      m.summary.toLowerCase().includes(search.toLowerCase())
  );

  const handleDelete = (e: React.MouseEvent, id: string) => {
    e.preventDefault();
    e.stopPropagation();
    if (confirm("Delete this meeting?")) {
      remove(id);
    }
  };

  return (
    <div className="p-6 max-w-4xl mx-auto">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-foreground">All Meetings</h1>
        <p className="text-muted-foreground text-sm mt-1">{meetings.length} meeting{meetings.length !== 1 ? "s" : ""} recorded</p>
      </div>

      <div className="relative mb-5">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        <input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search meetings..."
          className="w-full pl-9 pr-4 py-2.5 text-sm bg-card border border-card-border rounded-lg text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring"
        />
      </div>

      {filtered.length === 0 ? (
        <div className="bg-card border border-card-border rounded-xl p-12 text-center">
          <FileText className="h-12 w-12 text-muted-foreground/30 mx-auto mb-3" />
          <p className="text-sm font-medium text-foreground">
            {search ? "No meetings match your search" : "No meetings recorded yet"}
          </p>
          <p className="text-xs text-muted-foreground mt-1">
            {!search && "Go to Record to start capturing your first meeting."}
          </p>
        </div>
      ) : (
        <div className="space-y-2">
          {filtered.map((meeting) => {
            const pending = meeting.actionItems.filter((a) => !a.completed).length;
            const done = meeting.actionItems.filter((a) => a.completed).length;
            const duration = meeting.duration ? formatDuration(meeting.duration * 1000) : null;

            return (
              <Link key={meeting.id} href={`/meeting/${meeting.id}`}>
                <div className="bg-card border border-card-border rounded-xl p-4 hover:border-primary/40 transition-colors cursor-pointer group flex items-start gap-4">
                  <div className="h-9 w-9 rounded-lg bg-primary/10 flex items-center justify-center flex-shrink-0">
                    <FileText className="h-4 w-4 text-primary" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="font-medium text-sm text-foreground group-hover:text-primary transition-colors truncate">
                          {meeting.title}
                        </p>
                        <div className="flex items-center gap-2 mt-0.5 flex-wrap">
                          <span className="text-[10px] text-muted-foreground">
                            {format(parseISO(meeting.date), "MMM d, yyyy")}
                          </span>
                          {duration && (
                            <span className="text-[10px] text-muted-foreground flex items-center gap-0.5">
                              <Clock className="h-2.5 w-2.5" />
                              {duration}
                            </span>
                          )}
                        </div>
                      </div>
                      <div className="flex items-center gap-2 flex-shrink-0">
                        {pending > 0 && (
                          <span className="text-[10px] bg-amber-50 text-amber-600 border border-amber-200 rounded-full px-1.5 py-0.5 font-medium">
                            {pending} action{pending !== 1 ? "s" : ""}
                          </span>
                        )}
                        {done > 0 && pending === 0 && (
                          <span className="text-[10px] bg-emerald-50 text-emerald-600 border border-emerald-200 rounded-full px-1.5 py-0.5 font-medium flex items-center gap-0.5">
                            <CheckCircle2 className="h-2.5 w-2.5" />
                            All done
                          </span>
                        )}
                        <button
                          onClick={(e) => handleDelete(e, meeting.id)}
                          className="opacity-0 group-hover:opacity-100 h-6 w-6 rounded hover:bg-destructive/10 flex items-center justify-center transition-all"
                        >
                          <Trash2 className="h-3 w-3 text-destructive" />
                        </button>
                      </div>
                    </div>
                    {meeting.summary && (
                      <p className="text-xs text-muted-foreground mt-1.5 line-clamp-2 leading-relaxed">
                        {meeting.summary}
                      </p>
                    )}
                  </div>
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
