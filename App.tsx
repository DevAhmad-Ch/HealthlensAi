import React, { useState, useEffect, useRef } from 'react';
import { Activity, ShieldCheck, FileText, Loader2, Lock, AlertTriangle, Key, Mic, MicOff, Lightbulb } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { FileUpload } from './components/FileUpload';
import { AnalysisResult } from './components/AnalysisResult';
import { analyzeSymptoms } from './services/geminiService';
import { FileData, AnalysisState } from './types';

const LOADING_STEPS = [
  "Validating image relevance...",
  "Analyzing image patterns...",
  "Cross-referencing medical database...",
  "Formulating care recommendations...",
  "Finalizing report..."
];

const HEALTH_TIPS = [
  "Stay hydrated! Drinking water helps your body fight off infections.",
  "Sleep is the best medicine. Aim for 7-9 hours of rest.",
  "Wash your hands frequently to prevent the spread of germs.",
  "Keep wounds clean and covered to speed up healing.",
  "Monitor your temperature. A high fever needs attention.",
  "Don't ignore persistent pain. It's your body's alarm system."
];

const App: React.FC = () => {
  const [files, setFiles] = useState<FileData[]>([]);
  const [description, setDescription] = useState('');
  const [isDisclaimerAccepted, setIsDisclaimerAccepted] = useState(false);
  const [loadingStepIndex, setLoadingStepIndex] = useState(0);
  const [apiKeyError, setApiKeyError] = useState<boolean>(false);
  
  // Voice to text state
  const [isListening, setIsListening] = useState(false);
  const [interimTranscript, setInterimTranscript] = useState(''); // Visual feedback for what is being spoken
  const recognitionRef = useRef<any>(null); // Type as any for browser compatibility
  
  const [analysis, setAnalysis] = useState<AnalysisState>({
    isLoading: false,
    error: null,
    result: null,
  });

  const [dailyTip, setDailyTip] = useState('');

  // Initial Setup
  useEffect(() => {
    // 0. API Key Validation
    if (!process.env.API_KEY) {
      setApiKeyError(true);
      return;
    }

    // 1. Random Tip
    setDailyTip(HEALTH_TIPS[Math.floor(Math.random() * HEALTH_TIPS.length)]);

    // 2. Setup Speech Recognition
    // Prevent re-initialization if strict mode runs effect twice
    if (!recognitionRef.current && ('webkitSpeechRecognition' in window || 'SpeechRecognition' in window)) {
        const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
        const recognition = new SpeechRecognition();
        recognition.continuous = true;
        recognition.interimResults = true;
        recognition.lang = 'en-US'; // Explicitly set language for better accuracy

        recognition.onresult = (event: any) => {
            let finalTranscript = '';
            let currentInterim = '';

            for (let i = event.resultIndex; i < event.results.length; ++i) {
                if (event.results[i].isFinal) {
                    finalTranscript += event.results[i][0].transcript;
                } else {
                    currentInterim += event.results[i][0].transcript;
                }
            }
            
            // Update visual feedback
            setInterimTranscript(currentInterim);

            // Append final text
            if (finalTranscript) {
                setDescription(prev => {
                  const separator = prev.trim().length > 0 ? ' ' : '';
                  return prev + separator + finalTranscript;
                });
            }
        };

        recognition.onerror = (event: any) => {
            // Filter out 'no-speech' errors which are common and not critical
            if (event.error === 'no-speech') {
              return;
            }

            // Handle 'not-allowed' specifically without console spam
            if (event.error === 'not-allowed') {
                console.warn("Speech recognition permission denied.");
                setIsListening(false);
                setAnalysis(prev => ({
                    ...prev,
                    error: "Microphone access blocked. Please allow microphone permissions in your browser settings."
                }));
            } else {
                console.error("Speech recognition error", event.error);
                setIsListening(false);
            }
        };
        
        recognition.onend = () => {
            setIsListening(false);
            setInterimTranscript(''); // Clear interim when stopped
        };

        recognitionRef.current = recognition;
    }

    return () => {
      if (recognitionRef.current && isListening) {
        recognitionRef.current.stop();
      }
    };
  }, []);

  const toggleListening = () => {
      if (!recognitionRef.current) {
          alert("Your browser does not support voice input. Please use Chrome or Edge.");
          return;
      }

      try {
        if (isListening) {
            recognitionRef.current.stop();
            setIsListening(false);
        } else {
            // Clear previous errors when starting
            setAnalysis(prev => ({...prev, error: null}));
            recognitionRef.current.start();
            setIsListening(true);
        }
      } catch (err) {
        console.error("Error toggling speech recognition:", err);
        setIsListening(false);
      }
  };

  // Cycle through loading steps
  useEffect(() => {
    let interval: ReturnType<typeof setInterval>;
    if (analysis.isLoading) {
      setLoadingStepIndex(0);
      interval = setInterval(() => {
        setLoadingStepIndex(prev => (prev < LOADING_STEPS.length - 1 ? prev + 1 : prev));
      }, 1500); // Change text every 1.5s
    }
    return () => clearInterval(interval);
  }, [analysis.isLoading]);

  const handleAnalyze = async () => {
    if (!description.trim() || files.length === 0 || !isDisclaimerAccepted) return;

    setAnalysis({ isLoading: true, error: null, result: null });

    try {
      const imagesBase64 = files.map(f => f.base64);
      const result = await analyzeSymptoms(description, imagesBase64);
      setAnalysis({ isLoading: false, error: null, result });
    } catch (err: any) {
      setAnalysis({
        isLoading: false,
        error: err.message || 'An unexpected error occurred.',
        result: null,
      });
    }
  };

  const resetApp = () => {
    setFiles([]);
    setDescription('');
    setIsDisclaimerAccepted(false);
    setAnalysis({ isLoading: false, error: null, result: null });
  };

  if (apiKeyError) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
        <motion.div 
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          className="bg-white p-8 rounded-2xl shadow-xl max-w-md w-full text-center border border-red-100"
        >
          <div className="w-16 h-16 bg-red-100 text-red-600 rounded-full flex items-center justify-center mx-auto mb-6">
            <Key size={32} />
          </div>
          <h2 className="text-2xl font-bold text-gray-900 mb-2">Configuration Error</h2>
          <p className="text-gray-600 mb-6">
            The API Key is missing. Please ensure <code>process.env.API_KEY</code> is correctly configured in your environment.
          </p>
          <div className="bg-gray-100 p-3 rounded-lg text-xs font-mono text-gray-500 overflow-x-auto">
            Code: MISSING_ENV_VAR
          </div>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 text-gray-900 pb-12 font-sans print:bg-white print:pb-0">
      {/* Header */}
      <header className="bg-white border-b border-gray-200 sticky top-0 z-20 print:hidden">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <motion.div 
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            className="flex items-center gap-2"
          >
            <div className="w-8 h-8 bg-primary-600 rounded-lg flex items-center justify-center text-white shadow-sm">
              <Activity size={20} />
            </div>
            <span className="font-bold text-xl tracking-tight text-gray-900">HealthLens AI</span>
          </motion.div>
          <motion.div 
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            className="flex items-center gap-1.5 text-xs font-medium text-emerald-600 bg-emerald-50 px-3 py-1.5 rounded-full border border-emerald-100"
          >
            <ShieldCheck size={14} />
            <span>Secure & Private</span>
          </motion.div>
        </div>
      </header>

      <main className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-8 print:max-w-none print:w-full print:p-0 print:m-0">
        <AnimatePresence mode="wait">
          {!analysis.result ? (
            <motion.div 
              key="input-form"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="space-y-8"
            >
              {/* Intro */}
              <div className="text-center space-y-3 mb-10">
                <h1 className="text-3xl font-bold text-gray-900 sm:text-4xl">
                  Check Your Symptoms
                </h1>
                <p className="text-lg text-gray-600 max-w-xl mx-auto">
                  Upload photos and describe your symptoms for an instant, AI-powered health analysis.
                </p>
              </div>

              {/* Health Tip Card */}
              <motion.div 
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: 0.2 }}
                className="bg-indigo-50 border border-indigo-100 rounded-xl p-4 flex items-start gap-3 shadow-sm"
              >
                  <div className="bg-white p-2 rounded-full shadow-sm text-indigo-500">
                      <Lightbulb size={18} />
                  </div>
                  <div>
                      <h3 className="text-sm font-bold text-indigo-900 uppercase tracking-wide mb-1">Daily Health Tip</h3>
                      <p className="text-indigo-800 text-sm">{dailyTip}</p>
                  </div>
              </motion.div>

              {/* Form */}
              <div className="bg-white rounded-2xl shadow-sm border border-gray-200 overflow-hidden">
                <div className="p-6 sm:p-8 space-y-8">

                  {/* Step 1: Image */}
                  <div className="space-y-3">
                    <label className="block text-sm font-semibold text-gray-900 uppercase tracking-wide">
                      1. Upload Photos <span className="text-gray-400 font-normal normal-case ml-1">(Max 3)</span>
                    </label>
                    <FileUpload files={files} onFilesChange={setFiles} />
                  </div>

                  {/* Step 2: Description */}
                  <div className="space-y-3">
                    <label className="block text-sm font-semibold text-gray-900 uppercase tracking-wide flex justify-between items-center">
                      <span>2. Describe Symptoms</span>
                      <span className="text-xs text-gray-400 font-normal normal-case">Dictate or type</span>
                    </label>
                    <div className="relative">
                      <textarea
                        value={description}
                        onChange={(e) => setDescription(e.target.value)}
                        placeholder="E.g., Itching started 2 days ago, feels hot to touch..."
                        className="w-full min-h-[120px] p-4 pr-12 rounded-xl border-2 border-gray-200 focus:border-primary-500 focus:ring-0 resize-y transition-colors text-gray-700 bg-gray-50 focus:bg-white placeholder-gray-400"
                      />
                      
                      {/* Voice Input Button */}
                      <button 
                          onClick={toggleListening}
                          className={`absolute bottom-4 right-4 p-2 rounded-full transition-all ${
                              isListening 
                              ? 'bg-red-500 text-white animate-pulse shadow-red-200 shadow-lg' 
                              : 'bg-gray-100 text-gray-500 hover:bg-primary-100 hover:text-primary-600'
                          }`}
                          title={isListening ? "Stop listening" : "Start voice input"}
                      >
                          {isListening ? <MicOff size={20} /> : <Mic size={20} />}
                      </button>
                      
                      {!isListening && (
                          <FileText className="absolute top-4 right-4 text-gray-400 pointer-events-none" size={20} />
                      )}
                    </div>
                    
                    {/* Speech Recognition Status & Interim Results */}
                    <div className="min-h-[24px]">
                      {isListening && (
                          <div className="flex items-start gap-2 text-sm text-gray-600 animate-fade-in">
                              <span className="relative flex h-3 w-3 mt-1.5">
                                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75"></span>
                                <span className="relative inline-flex rounded-full h-3 w-3 bg-red-500"></span>
                              </span>
                              <p className="italic">
                                  {interimTranscript || "Listening..."}
                              </p>
                          </div>
                      )}
                    </div>

                  </div>

                  {/* Safety Gate Checkbox */}
                   <div className="bg-blue-50 p-4 rounded-xl border border-blue-100 flex items-start gap-3">
                      <div className="flex h-5 items-center">
                        <input
                          id="disclaimer-check"
                          type="checkbox"
                          checked={isDisclaimerAccepted}
                          onChange={(e) => setIsDisclaimerAccepted(e.target.checked)}
                          className="h-5 w-5 rounded border-gray-300 text-primary-600 focus:ring-primary-500 cursor-pointer"
                        />
                      </div>
                      <label htmlFor="disclaimer-check" className="text-sm text-blue-900 cursor-pointer select-none">
                        <span className="font-semibold">Mandatory Disclaimer:</span> I understand that HealthLens AI provides informational suggestions only and is <strong>not a substitute for professional medical advice</strong>.
                      </label>
                   </div>

                  {/* Error Message */}
                  {analysis.error && (
                    <motion.div 
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: 'auto' }}
                      className="p-4 bg-red-50 text-red-700 rounded-lg border border-red-100 text-sm flex items-center gap-2"
                    >
                      <AlertTriangle size={18} />
                      {analysis.error}
                    </motion.div>
                  )}

                  {/* Action Button */}
                  <button
                    onClick={handleAnalyze}
                    disabled={files.length === 0 || !description.trim() || !isDisclaimerAccepted || analysis.isLoading}
                    className={`w-full py-4 rounded-xl font-bold text-lg flex items-center justify-center gap-2 transition-all transform
                      ${(files.length === 0 || !description.trim() || !isDisclaimerAccepted || analysis.isLoading) 
                        ? 'bg-gray-100 text-gray-400 cursor-not-allowed border border-gray-200' 
                        : 'bg-primary-600 text-white hover:bg-primary-700 hover:shadow-lg hover:-translate-y-0.5 shadow-md shadow-primary-200'
                      }`}
                  >
                    {analysis.isLoading ? (
                      <div className="flex flex-col items-center gap-1">
                        <div className="flex items-center gap-2">
                          <Loader2 className="animate-spin" size={20} />
                          <span>Analyzing...</span>
                        </div>
                        <span className="text-xs font-normal opacity-90">{LOADING_STEPS[loadingStepIndex]}</span>
                      </div>
                    ) : (
                      <>
                        {isDisclaimerAccepted ? "Analyze Symptoms" : "Accept Disclaimer to Analyze"}
                      </>
                    )}
                  </button>
                </div>
                
                {/* Privacy Footer */}
                <div className="bg-gray-50 px-6 py-4 border-t border-gray-200 text-center flex items-center justify-center gap-2 text-gray-400 print:hidden">
                  <Lock size={12} />
                  <p className="text-xs">
                    Your health data is processed locally and communicates directly with Google.
                  </p>
                </div>
              </div>
            </motion.div>
          ) : (
            /* Results View */
            <motion.div
              key="analysis-result"
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
            >
              <AnalysisResult result={analysis.result} onReset={resetApp} />
            </motion.div>
          )}
        </AnimatePresence>
      </main>
    </div>
  );
};

export default App;