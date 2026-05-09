import { useState, useRef, useCallback, useEffect } from "react";
import type { TranscriptSegment } from "@/types";
import { generateId } from "@/lib/storage";
import { isAddressedToMe } from "@/lib/nlp";

export type RecordingStatus = "idle" | "recording" | "paused" | "error";

interface UseSpeechRecognitionReturn {
  status: RecordingStatus;
  segments: TranscriptSegment[];
  interimText: string;
  error: string | null;
  isSupported: boolean;
  startRecording: () => void;
  stopRecording: () => void;
  pauseRecording: () => void;
  resumeRecording: () => void;
  clearSegments: () => void;
  elapsedMs: number;
}

declare global {
  interface Window {
    SpeechRecognition: typeof SpeechRecognition;
    webkitSpeechRecognition: typeof SpeechRecognition;
  }
}

export function useSpeechRecognition(): UseSpeechRecognitionReturn {
  const [status, setStatus] = useState<RecordingStatus>("idle");
  const [segments, setSegments] = useState<TranscriptSegment[]>([]);
  const [interimText, setInterimText] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [elapsedMs, setElapsedMs] = useState(0);

  const recognitionRef = useRef<SpeechRecognition | null>(null);
  const startTimeRef = useRef<number>(0);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const pausedAtRef = useRef<number>(0);

  const SpeechRecognitionAPI =
    typeof window !== "undefined"
      ? window.SpeechRecognition || window.webkitSpeechRecognition
      : null;

  const isSupported = !!SpeechRecognitionAPI;

  const stopTimer = useCallback(() => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  const startTimer = useCallback((baseMs: number) => {
    stopTimer();
    const start = Date.now() - baseMs;
    timerRef.current = setInterval(() => {
      setElapsedMs(Date.now() - start);
    }, 500);
  }, [stopTimer]);

  const setupRecognition = useCallback(() => {
    if (!SpeechRecognitionAPI) return null;
    const rec = new SpeechRecognitionAPI();
    rec.continuous = true;
    rec.interimResults = true;
    rec.lang = "en-US";
    rec.maxAlternatives = 1;

    rec.onresult = (event: SpeechRecognitionEvent) => {
      let interim = "";
      const elapsed = Date.now() - startTimeRef.current;

      for (let i = event.resultIndex; i < event.results.length; i++) {
        const result = event.results[i];
        const text = result[0].transcript;

        if (result.isFinal) {
          const segment: TranscriptSegment = {
            id: generateId(),
            text: text.trim(),
            timestamp: elapsed,
            isAddressedToMe: isAddressedToMe(text),
            isFinal: true,
          };
          setSegments((prev) => [...prev, segment]);
          setInterimText("");
        } else {
          interim += text;
        }
      }

      if (interim) {
        setInterimText(interim);
      }
    };

    rec.onerror = (event: SpeechRecognitionErrorEvent) => {
      if (event.error === "aborted" || event.error === "no-speech") return;
      setError(`Speech recognition error: ${event.error}`);
      setStatus("error");
      stopTimer();
    };

    rec.onend = () => {
      if (status === "recording") {
        try {
          rec.start();
        } catch {}
      }
    };

    return rec;
  }, [SpeechRecognitionAPI, status, stopTimer]);

  const startRecording = useCallback(() => {
    if (!SpeechRecognitionAPI) {
      setError("Speech recognition is not supported in this browser.");
      setStatus("error");
      return;
    }

    setError(null);
    setSegments([]);
    setInterimText("");
    setElapsedMs(0);

    const rec = setupRecognition();
    if (!rec) return;
    recognitionRef.current = rec;

    try {
      rec.start();
      startTimeRef.current = Date.now();
      setStatus("recording");
      startTimer(0);
    } catch (e) {
      setError("Failed to start recording. Make sure microphone access is granted.");
      setStatus("error");
    }
  }, [SpeechRecognitionAPI, setupRecognition, startTimer]);

  const stopRecording = useCallback(() => {
    if (recognitionRef.current) {
      recognitionRef.current.onend = null;
      recognitionRef.current.stop();
      recognitionRef.current = null;
    }
    setInterimText("");
    setStatus("idle");
    stopTimer();
  }, [stopTimer]);

  const pauseRecording = useCallback(() => {
    if (recognitionRef.current) {
      recognitionRef.current.onend = null;
      recognitionRef.current.stop();
    }
    pausedAtRef.current = elapsedMs;
    setInterimText("");
    setStatus("paused");
    stopTimer();
  }, [elapsedMs, stopTimer]);

  const resumeRecording = useCallback(() => {
    if (!SpeechRecognitionAPI) return;
    const rec = setupRecognition();
    if (!rec) return;
    recognitionRef.current = rec;

    try {
      rec.start();
      startTimeRef.current = Date.now() - pausedAtRef.current;
      setStatus("recording");
      startTimer(pausedAtRef.current);
    } catch (e) {
      setError("Failed to resume recording.");
    }
  }, [SpeechRecognitionAPI, setupRecognition, startTimer]);

  const clearSegments = useCallback(() => {
    setSegments([]);
    setInterimText("");
    setElapsedMs(0);
  }, []);

  useEffect(() => {
    return () => {
      stopTimer();
      if (recognitionRef.current) {
        recognitionRef.current.onend = null;
        recognitionRef.current.stop();
      }
    };
  }, [stopTimer]);

  return {
    status,
    segments,
    interimText,
    error,
    isSupported,
    startRecording,
    stopRecording,
    pauseRecording,
    resumeRecording,
    clearSegments,
    elapsedMs,
  };
}
