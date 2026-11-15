import { AnimatePresence, motion } from "framer-motion";
import {
  Activity,
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  HeartPulse,
  LoaderCircle,
  Mic,
  MicOff,
  ShieldAlert,
  Stethoscope,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { AnalysisResult } from "./components/AnalysisResult";
import { FileUpload } from "./components/FileUpload";
import { analyzeSymptoms } from "./services/api";
import type { HealthInformation } from "./types";

const MAX_DESCRIPTION_LENGTH = 3_000;

interface RecognitionResultEvent extends Event {
  resultIndex: number;
  results: ArrayLike<ArrayLike<{ transcript: string }> & { isFinal: boolean }>;
}

interface SpeechRecognitionLike {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  onresult: ((event: RecognitionResultEvent) => void) | null;
  onerror: ((event: Event & { error: string }) => void) | null;
  onend: (() => void) | null;
  start(): void;
  stop(): void;
}

type SpeechRecognitionConstructor = new () => SpeechRecognitionLike;

declare global {
  interface Window {
    SpeechRecognition?: SpeechRecognitionConstructor;
    webkitSpeechRecognition?: SpeechRecognitionConstructor;
  }
}

export default function App() {
  const [description, setDescription] = useState("");
  const [files, setFiles] = useState<File[]>([]);
  const [acceptedNotice, setAcceptedNotice] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<HealthInformation | null>(null);
  const [isListening, setIsListening] = useState(false);
  const [interimTranscript, setInterimTranscript] = useState("");
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const recognitionActiveRef = useRef(false);
  const requestRef = useRef<AbortController | null>(null);

  useEffect(() => {
    const Recognition = window.SpeechRecognition ?? window.webkitSpeechRecognition;
    if (!Recognition) return;

    const recognition = new Recognition();
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.lang = "en-US";
    recognition.onresult = (event) => {
      let completed = "";
      let interim = "";
      for (let index = event.resultIndex; index < event.results.length; index += 1) {
        const transcript = event.results[index][0]?.transcript ?? "";
        if (event.results[index].isFinal) completed += transcript;
        else interim += transcript;
      }
      setInterimTranscript(interim);
      if (completed) {
        setDescription((current) =>
          `${current}${current.trim() ? " " : ""}${completed}`.slice(0, MAX_DESCRIPTION_LENGTH),
        );
      }
    };
    recognition.onerror = (event) => {
      recognitionActiveRef.current = false;
      setIsListening(false);
      setInterimTranscript("");
      if (event.error !== "no-speech") {
        setError("Voice input stopped. You can continue by typing your description.");
      }
    };
    recognition.onend = () => {
      recognitionActiveRef.current = false;
      setIsListening(false);
      setInterimTranscript("");
    };
    recognitionRef.current = recognition;

    return () => {
      requestRef.current?.abort();
      if (recognitionActiveRef.current) recognition.stop();
    };
  }, []);

  const canSubmit =
    acceptedNotice &&
    (description.trim().length > 0 || files.length > 0) &&
    !isLoading;

  async function handleAnalyze() {
    if (!canSubmit) return;
    setError(null);
    setIsLoading(true);
    const controller = new AbortController();
    requestRef.current = controller;

    try {
      const information = await analyzeSymptoms(
        description.trim(),
        files,
        controller.signal,
      );
      setResult(information);
    } catch (caught) {
      if (!controller.signal.aborted) {
        setError(
          caught instanceof Error
            ? caught.message
            : "We could not retrieve health information. Please try again later.",
        );
      }
    } finally {
      if (requestRef.current === controller) requestRef.current = null;
      setIsLoading(false);
    }
  }

  function reset() {
    requestRef.current?.abort();
    if (recognitionActiveRef.current) recognitionRef.current?.stop();
    recognitionActiveRef.current = false;
    setDescription("");
    setFiles([]);
    setAcceptedNotice(false);
    setError(null);
    setResult(null);
    setIsListening(false);
  }

  function toggleVoiceInput() {
    const recognition = recognitionRef.current;
    if (!recognition) {
      setError("Voice input is not available in this browser. You can type instead.");
      return;
    }
    setError(null);
    if (isListening) {
      recognition.stop();
      recognitionActiveRef.current = false;
      setIsListening(false);
    } else {
      try {
        recognition.start();
        recognitionActiveRef.current = true;
        setIsListening(true);
      } catch {
        setError("Could not start voice input. Check microphone permission or type instead.");
      }
    }
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-4xl items-center gap-3 px-4 py-4 sm:px-6">
          <div className="rounded-xl bg-blue-600 p-2 text-white">
            <HeartPulse aria-hidden="true" size={22} />
          </div>
          <div>
            <p className="font-semibold tracking-tight">HealthLens AI</p>
            <p className="text-xs text-slate-500">General health information, with context</p>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-4xl px-4 py-8 sm:px-6 sm:py-12">
        <section className="mb-8 max-w-2xl">
          <p className="mb-3 inline-flex items-center gap-2 rounded-full bg-blue-50 px-3 py-1 text-sm font-medium text-blue-800">
            <Activity aria-hidden="true" size={16} />
            Health information assistant
          </p>
          <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">
            Understand what to ask next.
          </h1>
          <p className="mt-3 text-base leading-7 text-slate-600">
            Describe a concern or add a photo to receive general, AI-generated
            information and questions you may want to discuss with a qualified
            healthcare professional.
          </p>
        </section>

        <section
          aria-labelledby="urgent-care-title"
          className="mb-6 rounded-2xl border border-red-200 bg-red-50 p-4 sm:p-5"
        >
          <div className="flex items-start gap-3">
            <ShieldAlert className="mt-0.5 shrink-0 text-red-700" aria-hidden="true" />
            <div>
              <h2 id="urgent-care-title" className="font-semibold text-red-950">
                Need urgent help?
              </h2>
              <p className="mt-1 text-sm leading-6 text-red-900">
                If you may be having a medical emergency—for example, severe
                trouble breathing, chest pain, signs of stroke, severe bleeding,
                or loss of consciousness—contact local emergency services now.
                Do not wait for an AI response.
              </p>
            </div>
          </div>
        </section>

        <AnimatePresence mode="wait">
          {result ? (
            <motion.div
              key="result"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
            >
              <button
                type="button"
                onClick={reset}
                className="mb-5 inline-flex items-center gap-2 text-sm font-medium text-blue-700 hover:text-blue-900"
              >
                <ArrowLeft aria-hidden="true" size={16} />
                Start a new question
              </button>
              <AnalysisResult result={result} />
            </motion.div>
          ) : (
            <motion.section
              key="form"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              aria-labelledby="form-title"
              className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-8"
            >
              <h2 id="form-title" className="text-lg font-semibold">
                Share what is concerning you
              </h2>
              <p className="mt-1 text-sm text-slate-600">
                Avoid including names, contact details, or other identifying
                information. Text or a photo is optional.
              </p>

              <div className="mt-6">
                <FileUpload files={files} onFilesChange={setFiles} />
              </div>

              <div className="mt-6">
                <div className="mb-2 flex items-center justify-between gap-3">
                  <label htmlFor="symptom-description" className="text-sm font-medium">
                    Describe the concern
                  </label>
                  <button
                    type="button"
                    onClick={toggleVoiceInput}
                    aria-pressed={isListening}
                    className="inline-flex items-center gap-2 rounded-lg border border-slate-300 px-3 py-2 text-sm font-medium hover:bg-slate-50"
                  >
                    {isListening ? (
                      <MicOff aria-hidden="true" size={16} />
                    ) : (
                      <Mic aria-hidden="true" size={16} />
                    )}
                    {isListening ? "Stop voice input" : "Use voice"}
                  </button>
                </div>
                <textarea
                  id="symptom-description"
                  value={description}
                  onChange={(event) =>
                    setDescription(event.target.value.slice(0, MAX_DESCRIPTION_LENGTH))
                  }
                  maxLength={MAX_DESCRIPTION_LENGTH}
                  rows={5}
                  placeholder="What are you experiencing, and when did it begin?"
                  className="w-full resize-y rounded-xl border border-slate-300 bg-white p-3 text-sm leading-6 placeholder:text-slate-400"
                />
                <div className="mt-1 flex justify-between text-xs text-slate-500">
                  <span aria-live="polite">
                    {isListening ? interimTranscript || "Listening…" : "You can edit your description."}
                  </span>
                  <span>{description.length}/{MAX_DESCRIPTION_LENGTH}</span>
                </div>
              </div>

              <div className="mt-6 rounded-xl border border-amber-200 bg-amber-50 p-4">
                <div className="flex items-start gap-3">
                  <AlertTriangle className="mt-0.5 shrink-0 text-amber-800" aria-hidden="true" size={18} />
                  <p className="text-sm leading-6 text-amber-950">
                    This tool cannot diagnose or rule out a condition. AI can be
                    inaccurate. For personal medical decisions, consult a
                    qualified healthcare professional.
                  </p>
                </div>
                <label className="mt-3 flex cursor-pointer items-start gap-3 text-sm text-amber-950">
                  <input
                    type="checkbox"
                    checked={acceptedNotice}
                    onChange={(event) => setAcceptedNotice(event.target.checked)}
                    className="mt-1 size-4 accent-blue-600"
                  />
                  <span>
                    I understand this provides general information, not medical
                    advice or a diagnosis.
                  </span>
                </label>
              </div>

              <p className="mt-4 text-xs leading-5 text-slate-500">
                When you submit, your description and any selected image are sent
                to this app&apos;s server and then to its configured AI provider
                for processing. The app does not save them. The provider may
                handle submitted data under its own terms; do not submit
                identifying or highly sensitive information. If you use voice
                input, your browser&apos;s speech-recognition provider may also
                process the audio.
              </p>

              {error && (
                <div
                  role="alert"
                  className="mt-4 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-900"
                >
                  {error}
                </div>
              )}

              <button
                type="button"
                onClick={handleAnalyze}
                disabled={!canSubmit}
                className="mt-6 inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-blue-700 px-5 py-3 font-semibold text-white transition hover:bg-blue-800 disabled:cursor-not-allowed disabled:bg-slate-300"
              >
                {isLoading ? (
                  <>
                    <LoaderCircle className="animate-spin" aria-hidden="true" size={18} />
                    Preparing general information…
                  </>
                ) : (
                  <>
                    <Stethoscope aria-hidden="true" size={18} />
                    Continue
                  </>
                )}
              </button>
              <p className="mt-3 text-center text-xs text-slate-500">
                AI-generated content is not reviewed by a clinician.
              </p>
            </motion.section>
          )}
        </AnimatePresence>

        <footer className="mt-8 border-t border-slate-200 pt-5 text-xs leading-5 text-slate-500">
          <p className="flex items-start gap-2">
            <CheckCircle2 className="mt-0.5 shrink-0" aria-hidden="true" size={14} />
            No account is required. The application does not persist submitted
            symptom descriptions or images. Avoid entering identifiable health
            information.
          </p>
        </footer>
      </main>
    </div>
  );
}
