import React, { useState, useCallback, useRef, useEffect } from 'react';
import { 
    Upload, RotateCw, RefreshCw, Clipboard, FileText, Zap, Home, History, User, Mic, StopCircle, Download 
} from 'lucide-react';
// Assuming these files exist in your project structure
import Historypage from './HistoryPage'; 
import ProfilePage, { getInitialMode } from './ProfilePage'; 

// --- CONFIGURATION ---
// FIX: We rely on VITE_API_BASE_URL (which should be http://localhost:8080/api/v1)
const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8080/api/v1';
const TRANSCRIBE_URL = `${API_BASE_URL}/transcribe`;

const DRAFT_STORAGE_KEY = 'stt_draft';
const HISTORY_STORAGE_KEY = 'transcriptions';
const AUTOSAVE_INTERVAL_MS = 10000; // 10 seconds

const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
const isSpeechRecognitionSupported = !!SpeechRecognition;

// --- 1. Language Options ---
const LANGUAGES = [
    { code: 'en-US', name: 'English (US)' },
    { code: 'es-ES', name: 'Spanish (Spain)' },
    { code: 'fr-FR', name: 'French (France)' },
    { code: 'de-DE', name: 'German (Germany)' },
    { code: 'ja-JP', name: 'Japanese (Japan)' },
];

// --- History Utility (Uses local storage - will be replaced by backend calls) ---
const saveToHistory = (transcript, method = 'live') => {
    if (!transcript || transcript.trim().length === 0) return;
    try {
        const history = JSON.parse(localStorage.getItem(HISTORY_STORAGE_KEY) || '[]');
        const newEntry = { 
            id: Date.now(), 
            text: transcript, 
            method, 
            date: new Date().toISOString() 
        };
        localStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify([newEntry, ...history]));
    } catch (e) {
        console.error("Could not save to history:", e);
    }
};

// --- 2. Navigation Component (Sidebar) ---
const Sidebar = ({ currentPage, onNavigate, isDark, toggleDark }) => {
    const navItems = [
        { name: 'Home', icon: Home, page: 'home' },
        { name: 'History', icon: History, page: 'history' },
        { name: 'Profile', icon: User, page: 'profile' },
    ];

    return (
        <nav className="flex flex-col p-4 space-y-2 border-r border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 h-full shadow-lg transition-colors duration-300">
            <div className="text-xl font-extrabold text-emerald-600 mb-6 flex items-center">
                <Zap className="w-6 h-6 mr-2" /> STT App
            </div>
            {navItems.map((item) => (
                <button
                    key={item.page}
                    onClick={() => onNavigate(item.page)}
                    aria-label={`Go to ${item.name} page`}
                    className={`flex items-center p-3 rounded-xl transition duration-200 w-full text-left font-medium ${
                        currentPage === item.page
                            ? 'bg-emerald-500 text-white shadow-md'
                            : 'text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800 hover:text-emerald-500'
                    }`}
                >
                    <item.icon className="w-5 h-5 mr-3" />
                    <span>{item.name}</span>
                </button>
            ))}
             <div className="pt-4 mt-auto">
                <button
                    onClick={toggleDark}
                    aria-label={isDark ? "Switch to Light Mode" : "Switch to Dark Mode"}
                    className="flex items-center p-3 rounded-xl transition duration-200 w-full text-left font-medium text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800 hover:text-emerald-500"
                    title={isDark ? "Switch to Light Mode" : "Switch to Dark Mode"}
                >
                    {isDark ? (
                        <Zap className="w-5 h-5 mr-3 text-yellow-400" />
                    ) : (
                        <Zap className="w-5 h-5 mr-3 text-gray-700" />
                    )}
                    <span>{isDark ? "Light Mode" : "Dark Mode"}</span>
                </button>
            </div>
        </nav>
    );
};

// --- 3. Live Speech Converter Component ---
const LiveSpeechConverter = ({ setError, finalTranscript, setFinalTranscript, clearText, selectedLanguage, micPermission }) => {
    const [isListening, setIsListening] = useState(false);
    const recognitionRef = useRef(null);

    // Initialize/Update Speech Recognition based on language
    useEffect(() => {
        if (!isSpeechRecognitionSupported) return;

        const recognition = recognitionRef.current || new SpeechRecognition();
        recognition.continuous = true;
        recognition.interimResults = true;
        recognition.lang = selectedLanguage;

        recognition.onstart = () => {
            setIsListening(true);
            setError(`Listening... Language: ${selectedLanguage}. Speak now!`);
        };

        recognition.onresult = (event) => {
            let current = '';
            let final = '';
            for (let i = event.resultIndex; i < event.results.length; i++) {
                const transcript = event.results[i][0].transcript;
                if (event.results[i].isFinal) {
                    final += transcript + ' ';
                } else {
                    current += transcript;
                }
            }
            // Append final results to state, keeping interim separate if needed (basic implementation shown)
            setFinalTranscript(prev => prev + final);
        };

        recognition.onerror = (event) => {
            setError(`Speech recognition error: ${event.error}. Try again.`);
            setIsListening(false);
            if(recognitionRef.current) recognitionRef.current.stop();
        };

        recognition.onend = () => {
            // Only save and stop if listening was manually stopped or ended by system
            if (isListening) { 
                setIsListening(false);
                setError("Listening stopped. Finalizing transcript.");
                // NOTE: This call should eventually hit the backend API to save to MongoDB
                saveToHistory(finalTranscript, 'live'); 
            }
        };

        recognitionRef.current = recognition;

        return () => {
            if (recognitionRef.current) {
                recognitionRef.current.onend = null;
                 recognitionRef.current.stop();
            }
        };
    }, [setError, setFinalTranscript, isListening, selectedLanguage, finalTranscript]);

    const handleStartListening = () => {
        if (!micPermission) {
             setError("Microphone permission is required to start live recording.");
             return;
        }
        if (recognitionRef.current && !isListening) {
            clearText();
            try {
                recognitionRef.current.start();
            } catch (err) {
                // Ignore InvalidStateError if already active
                if (err.name === 'InvalidStateError') {
                    console.warn("Speech recognition already active, ignoring start command.");
                } else {
                    console.error("Error starting recognition:", err);
                }
            }
        }
    };

    const handleStopListening = () => {
        if (recognitionRef.current && isListening) {
            recognitionRef.current.stop();
        }
    };

    return (
        <div className="w-full space-y-4">
            <h3 className='text-xl font-bold text-gray-800 dark:text-white flex items-center'>
                <Mic className="w-5 h-5 mr-2 text-red-500" /> Live Speech Recorder
            </h3>
            
            <div className="flex items-center space-x-4">
                <div className="flex-1 flex justify-center p-6 border border-gray-200 dark:border-gray-700 rounded-xl">
                    {!isSpeechRecognitionSupported ? (
                        <p className="text-red-500 font-semibold">Browser not supported for live speech.</p>
                    ) : (
                        <button
                            onClick={isListening ? handleStopListening : handleStartListening}
                            disabled={!micPermission} 
                            className={`flex items-center px-6 py-3 text-lg font-bold rounded-full transition duration-300 transform shadow-lg active:scale-[0.98] focus:outline-none disabled:opacity-50 disabled:cursor-not-allowed ${
                                isListening
                                    ? 'bg-red-600 text-white hover:bg-red-700 ring-4 ring-red-300 dark:ring-red-600/50 animate-pulse' 
                                    : 'bg-emerald-500 text-white hover:bg-emerald-600'
                            }`}
                        >
                            {isListening ? (
                                <><StopCircle className="w-6 h-6 mr-2" /> STOP RECORDING</>
                            ) : (
                                <><Mic className="w-6 h-6 mr-2" /> START LISTENING</>
                            )}
                        </button>
                    )}
                </div>
            </div>
        </div>
    );
}

// --- 4. Main Converter Component (Audio File Upload) ---
const SpeechToTextConverter = ({ setError, setFinalTranscript, clearText, isProcessing, setIsProcessing, fileInputRef, selectedLanguage, autoPunctuate, autoCapitalize }) => {
    const [audioFile, setAudioFile] = useState(null);
    const [audioFileName, setAudioFileName] = useState('');
    const [audioURL, setAudioURL] = useState(null); 
    const [audioFileSize, setAudioFileSize] = useState(null); 
    const [audioDuration, setAudioDuration] = useState(0); // Audio Duration state
    const [isDragOver, setIsDragOver] = useState(false); 

    const localClearFile = useCallback(() => {
        if (audioURL) {
            URL.revokeObjectURL(audioURL);
        }
        setAudioFile(null);
        setAudioFileName('');
        setAudioURL(null);
        setAudioFileSize(null);
        setAudioDuration(0); // Clear duration
        if (fileInputRef.current) {
            fileInputRef.current.value = "";
        }
    }, [audioURL, fileInputRef]);

    // NEW LOGIC: Analyze file duration and size
    const processNewFile = (file) => {
        setError('');
        clearText();

        if (audioURL) {
            URL.revokeObjectURL(audioURL);
        }

        if (file) {
            const MAX_SIZE = 50 * 1024 * 1024; 
            if (file.size > MAX_SIZE) {
                setError(`File size exceeds the limit of 50MB. Please upload a smaller file.`);
                localClearFile();
                return;
            }

            if (!file.type.startsWith('audio/')) {
                setError("Please upload a valid audio file (e.g., MP3, WAV, FLAC).");
                localClearFile();
                return;
            } 
            
            // Client-side analysis for duration and estimated cost
            const reader = new FileReader();
            reader.onload = function(e) {
                const audio = new Audio(e.target.result);
                audio.onloadedmetadata = function() {
                    const duration = audio.duration;
                    setAudioDuration(duration);
                    
                    const minutes = Math.floor(duration / 60);
                    const seconds = Math.round(duration % 60);
                    const costMsg = (duration > 0) ? 
                        `Duration: ${minutes}m ${seconds}s. Estimated Cost: ${(duration / 60).toFixed(1)} minutes.` : 
                        `Duration unknown.`;
                    
                    setError(`File loaded. ${costMsg}`);
                };
            };
            reader.readAsDataURL(file); // Read file to get duration

            setAudioFile(file);
            setAudioFileName(file.name);
            setAudioFileSize((file.size / (1024 * 1024)).toFixed(2));
            setAudioURL(URL.createObjectURL(file));
        } else {
            localClearFile();
        }
    };

    const handleFileChange = (event) => {
        processNewFile(event.target.files[0]);
    };

    // --- Drag & Drop Handlers ---
    const handleDragOver = (e) => {
        e.preventDefault();
        setIsDragOver(true);
    };

    const handleDragLeave = (e) => {
        e.preventDefault();
        setIsDragOver(false);
    };

    const handleDrop = (e) => {
        e.preventDefault();
        setIsDragOver(false);
        if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
            processNewFile(e.dataTransfer.files[0]);
        }
    };

    const handleProcessAudio = async () => {
        if (!audioFile) {
            setError("Please upload an audio file first.");
            return;
        }
        
        // Final check on API URL before processing
        if (!TRANSCRIBE_URL || TRANSCRIBE_URL.includes('your-backend-api.com')) {
             setError("API URL not configured! Check your .env file and VITE_API_BASE_URL.");
             return;
        }

        setIsProcessing(true);
        setError('');
        setFinalTranscript('');
        
        const formData = new FormData();
        formData.append('audio', audioFile);
        formData.append('language', selectedLanguage); 
        formData.append('autoPunctuate', autoPunctuate); 
        formData.append('autoCapitalize', autoCapitalize);
        // Pass duration to backend for logging
        formData.append('durationSeconds', audioDuration); 

        try {
            // FIX: Using the correct TRANSCRIBE_URL constant
            const response = await fetch(TRANSCRIBE_URL, {
                method: 'POST',
                body: formData, 
            });

            if (!response.ok) {
                const errorData = await response.json().catch(() => ({ message: 'Server error occurred or sent non-JSON response.' }));
                throw new Error(`Transcription failed: ${errorData.message || response.statusText}. Status: ${response.status}`);
            }

            const result = await response.json();

            if (result.transcript) {
                setFinalTranscript(result.transcript);
                setError(`Transcription successful! Record ID: ${result.recordId}`);
                // NOTE: History save is now handled by the backend after success
            } else {
                setFinalTranscript("Transcription completed, but the result format was unexpected.");
                setError("Transcription completed with an unexpected result. ⚠️");
            }
            
        } catch (err) {
            console.error('API Error:', err);
            setError(err.message || 'An unknown error occurred during processing. Check console.');
            setFinalTranscript('');
        } finally {
            localClearFile();
            setIsProcessing(false);
        }
    };
    
    const minutesDisplay = Math.floor(audioDuration / 60);
    const secondsDisplay = Math.round(audioDuration % 60);

    return (
        <div className="w-full space-y-6">
            <h3 className='text-xl font-bold text-gray-800 dark:text-white flex items-center'>
                <Upload className="w-5 h-5 mr-2 text-emerald-500" /> Audio File Transcription
            </h3>
            
            <div className="flex flex-col space-y-3">
                <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300">Upload Audio File (.mp3, .wav, etc.)</label>
                <div className="flex items-center space-x-3">
                    <input
                        type="file"
                        accept="audio/*"
                        ref={fileInputRef}
                        onChange={handleFileChange}
                        className="hidden" 
                        id="audio-upload"
                        disabled={isProcessing}
                    />
                    <label 
                        htmlFor="audio-upload" 
                        onDragOver={handleDragOver} 
                        onDragLeave={handleDragLeave}
                        onDrop={handleDrop}
                        className={`flex-1 flex flex-col items-center justify-center py-5 px-4 text-sm font-bold rounded-lg transition duration-300 transform shadow-md cursor-pointer border-2 border-dashed 
                            ${audioFile 
                                ? 'border-emerald-500 bg-emerald-50 dark:bg-emerald-900/50 text-emerald-700 dark:text-emerald-300' 
                                : isDragOver 
                                    ? 'border-dashed border-4 border-lime-400 bg-lime-50 dark:bg-gray-700 text-lime-700 dark:text-lime-400'
                                    : 'border-gray-300 dark:border-gray-600 bg-gray-50 dark:bg-gray-700 text-gray-700 dark:text-gray-300 hover:border-emerald-400 dark:hover:border-emerald-500 hover:bg-emerald-50 dark:hover:bg-gray-700'
                            }`}
                    >
                        <Upload className="w-6 h-6 mb-1" /> 
                        <span className='text-xs sm:text-sm'>{audioFileName || "Click to Choose or Drag & Drop Audio File (Max 50MB)"}</span>
                    </label>
                    
                    <button
                        onClick={handleProcessAudio}
                        className="w-1/3 sm:w-1/4 flex items-center justify-center py-3 px-4 text-sm font-bold rounded-lg transition duration-300 transform shadow-md active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed bg-gradient-to-r from-emerald-500 to-lime-400 text-white hover:from-emerald-600 hover:to-lime-500"
                        disabled={!audioFile || isProcessing}
                    >
                        {isProcessing ? (
                            <><RotateCw className="w-5 h-5 animate-spin" /></>
                        ) : (
                            <><FileText className="w-5 h-5 mr-1" /> Process</>
                        )}
                    </button>
                </div>
            </div>

            {audioFile && audioURL && (
                <div className="p-4 bg-gray-50 dark:bg-gray-700 border border-gray-200 dark:border-gray-600 rounded-xl space-y-3">
                    <p className="text-sm font-medium text-gray-700 dark:text-gray-300 flex items-center justify-between">
                        <span>File Ready: <strong className="text-emerald-600 dark:text-emerald-400">{audioFileName}</strong></span>
                        <span className="text-xs text-gray-500 dark:text-gray-400">
                            Size: {audioFileSize} MB 
                            {audioDuration > 0 && ` | Duration: ${minutesDisplay}m ${secondsDisplay}s`}
                        </span>
                    </p>
                    <audio controls src={audioURL} className="w-full rounded-lg" />
                </div>
            )}
        </div>
    );
};


// --- 5. App Shell (The new main component) ---
const FullScreenWebsite = () => {
    // State management
    const [currentPage, setCurrentPage] = useState('home');
    const [isProcessing, setIsProcessing] = useState(false);
    const [finalTranscript, setFinalTranscript] = useState('');
    const [error, setError] = useState('');
    const [selectedLanguage, setSelectedLanguage] = useState(LANGUAGES[0].code);
    const [isDark, setIsDark] = useState(getInitialMode);
    
    // Feature States
    const [autoPunctuate, setAutoPunctuate] = useState(true);
    const [autoCapitalize, setAutoCapitalize] = useState(true);
    const [micPermission, setMicPermission] = useState(false); 

    const fileInputRef = useRef(null);

    // --- Utility: Check Mic Permission on Load ---
    useEffect(() => {
        if (!isSpeechRecognitionSupported) return;
        navigator.mediaDevices.getUserMedia({ audio: true })
            .then(() => setMicPermission(true))
            .catch(() => setMicPermission(false));
    }, []);

    // --- Dark Mode Toggle ---
    useEffect(() => {
        const root = window.document.documentElement;
        // FIX: Ensure class list manipulation is clean
        root.classList.toggle('dark', isDark);
        root.classList.toggle('light', !isDark);
        localStorage.setItem('theme', isDark ? 'dark' : 'light');
    }, [isDark]);

    const toggleDark = () => setIsDark(prev => !prev);
    
    // --- Auto-Save Draft Logic (FIXED: Removed blocking window.confirm) ---
    useEffect(() => {
        const savedDraft = localStorage.getItem(DRAFT_STORAGE_KEY);
        if (savedDraft) {
            const draft = JSON.parse(savedDraft);
            
            // FIX: Removed window.confirm and set a temporary error message instead
            setFinalTranscript(draft.text);
            setError(`Draft restored from ${new Date(draft.timestamp).toLocaleTimeString()}.`);
            setTimeout(() => setError(''), 4000);

            // Clean up draft after restoring
            localStorage.removeItem(DRAFT_STORAGE_KEY);
        }

        const intervalId = setInterval(() => {
            if (finalTranscript.trim().length > 0 && !isProcessing) {
                const draft = {
                    text: finalTranscript,
                    timestamp: Date.now(),
                };
                localStorage.setItem(DRAFT_STORAGE_KEY, JSON.stringify(draft));
            }
        }, AUTOSAVE_INTERVAL_MS);

        return () => clearInterval(intervalId);
    }, [finalTranscript, isProcessing]);


    const handleNavigate = useCallback((page) => {
        setCurrentPage(page);
    }, []);

    // --- Utility Function: Copy to Clipboard ---
    const copyToClipboard = () => {
        if (!finalTranscript) {
            setError("No text to copy!");
            setTimeout(() => setError(''), 2000);
            return;
        }
        
        navigator.clipboard.writeText(finalTranscript).then(() => {
            setError("Text copied to clipboard! ✅");
        }).catch(() => {
            setError("Failed to copy text. ❌");
        });
        setTimeout(() => setError(''), 2000);
    };

    // --- Utility Function: Clear All ---
    const clearText = useCallback(() => {
        setFinalTranscript('');
        setError('');
        localStorage.removeItem(DRAFT_STORAGE_KEY);
    }, []);

    // --- Utility Function: Download TXT ---
    const downloadText = (content, filename, mimeType) => {
        const blob = new Blob([content], { type: mimeType });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = filename;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
    };

    const downloadTXT = () => {
        if (!finalTranscript) {
            setError("No transcript to download!");
            setTimeout(() => setError(''), 2000);
            return;
        }
        downloadText(finalTranscript, `transcript-${Date.now()}.txt`, 'text/plain;charset=utf-8');
        setError("Transcript downloaded as TXT! ✅");
        setTimeout(() => setError(''), 2000);
    };

    // --- Utility Function: Download SRT (Placeholder for Timestamp Logic) ---
    const downloadSRT = () => {
        if (!finalTranscript) {
            setError("No transcript to download!");
            setTimeout(() => setError(''), 2000);
            return;
        }

        const PLACEHOLDER_SRT_CONTENT = 
`1
00:00:00,000 --> 00:00:05,000
${finalTranscript.substring(0, Math.min(finalTranscript.length, 100))}...

2
00:00:05,000 --> 00:00:10,000
(NOTE: Full SRT requires word-level timestamps from your backend API!)`;

        downloadText(PLACEHOLDER_SRT_CONTENT, `captions-${Date.now()}.srt`, 'application/x-subrip');
        setError("SRT Placeholder downloaded! Backend must provide timestamps for full functionality. ✅");
        setTimeout(() => setError(''), 3000);
    };

    // --- Word Count & Read Time ---
    const wordCount = finalTranscript.trim().length > 0 ? finalTranscript.trim().split(/\s+/).length : 0;
    const readTime = Math.ceil(wordCount / 180); // Avg 180 WPM

    // --- Home Content Wrapper ---
    const HomeContent = () => (
        <div className="w-full max-w-4xl bg-white dark:bg-gray-800 p-6 sm:p-8 rounded-2xl shadow-xl space-y-8 transition-colors duration-300">
            <h1 className='text-3xl sm:text-4xl font-extrabold text-center text-emerald-600 tracking-tight flex items-center justify-center'>
                <Zap className="w-7 h-7 sm:w-8 sm:h-8 mr-3" /> Transcriber Hub
            </h1>

            {/* Error/Status Banner */}
            {error && (
                <div className={`p-3 text-sm rounded-lg border ${error.includes('failed') || error.includes('valid') || error.includes('limit') || error.includes('error') || error.includes('required') ? 'bg-red-100 dark:bg-red-900 border-red-400 dark:border-red-600 text-red-700 dark:text-red-300' : 'bg-emerald-100 dark:bg-emerald-900 border-emerald-400 dark:border-emerald-600 text-emerald-700 dark:text-emerald-300'}`}>
                    {error}
                </div>
            )}
            
            {/* API Warning/Status */}
             {!TRANSCRIBE_URL || TRANSCRIBE_URL.includes('localhost:8080') ? ( // Check if the default is still active
                <div className="p-2 text-xs text-center text-gray-500 dark:text-gray-400 border-b dark:border-gray-700">
                    Backend API: <strong className="text-emerald-600 dark:text-emerald-400">{TRANSCRIBE_URL}</strong>
                </div>
             ) : (
                 <div className="p-3 text-sm rounded-lg border bg-yellow-100 dark:bg-yellow-900 border-yellow-400 dark:border-yellow-600 text-yellow-700 dark:text-yellow-300 font-semibold">
                    <p>⚠️ **API PATH CHECK:** Using default local path. Ensure your backend is running on port 8080 and connected to MongoDB.</p>
                 </div>
             )}

            {/* Language & Formatting Controls */}
            <div className='flex flex-col sm:flex-row justify-between items-center space-y-2 sm:space-y-0'>
                {/* Formatting Toggles */}
                <div className='flex space-x-3 text-sm'>
                    <label className='flex items-center text-gray-700 dark:text-gray-300 cursor-pointer' title="Enable AI-driven punctuation">
                        <input type='checkbox' checked={autoPunctuate} onChange={() => setAutoPunctuate(p => !p)} className='w-4 h-4 text-emerald-600 border-gray-300 rounded focus:ring-emerald-500 mr-2' disabled={isProcessing} />
                        Auto Punctuate
                    </label>
                    <label className='flex items-center text-gray-700 dark:text-gray-300 cursor-pointer' title="Enable AI-driven capitalization">
                        <input type='checkbox' checked={autoCapitalize} onChange={() => setAutoCapitalize(p => !p)} className='w-4 h-4 text-emerald-600 border-gray-300 rounded focus:ring-emerald-500 mr-2' disabled={isProcessing} />
                        Auto Capitalize
                    </label>
                </div>

                {/* Language Selector */}
                <div className='flex'>
                    <label htmlFor="language-select" className="text-sm font-medium text-gray-700 dark:text-gray-300 mr-3 self-center">Language:</label>
                    <select 
                        id="language-select"
                        value={selectedLanguage}
                        onChange={(e) => setSelectedLanguage(e.target.value)}
                        className="p-2 border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-white rounded-lg shadow-sm focus:ring-emerald-500 focus:border-emerald-500 transition-colors"
                        disabled={isProcessing}
                    >
                        {LANGUAGES.map(lang => (
                            <option key={lang.code} value={lang.code}>{lang.name}</option>
                        ))}
                    </select>
                </div>
            </div>

            {/* Live Speech Component */}
            <LiveSpeechConverter 
                setError={setError} 
                finalTranscript={finalTranscript} 
                setFinalTranscript={setFinalTranscript} 
                clearText={clearText}
                selectedLanguage={selectedLanguage}
                micPermission={micPermission} 
            />

            <div className="relative flex justify-center py-4">
                <div className="absolute inset-0 flex items-center" aria-hidden="true">
                    <div className="w-full border-t border-gray-300 dark:border-gray-600" />
                </div>
                <div className="relative flex justify-center">
                    <span className="bg-white dark:bg-gray-800 px-3 text-base font-semibold text-gray-500 dark:text-gray-400">OR</span>
                </div>
            </div>

            {/* Audio File Upload Component */}
            <SpeechToTextConverter 
                setError={setError}
                setFinalTranscript={setFinalTranscript}
                clearText={clearText}
                isProcessing={isProcessing}
                setIsProcessing={setIsProcessing}
                fileInputRef={fileInputRef}
                selectedLanguage={selectedLanguage}
                autoPunctuate={autoPunctuate}
                autoCapitalize={autoCapitalize}
            />

            {/* Main Text Output Area */}
            <div className="relative mt-6">
                <div className="flex justify-end mb-2">
                    <button
                        onClick={() => document.getElementById('transcript-textarea').focus()}
                        className="flex items-center text-sm font-semibold text-gray-700 dark:text-gray-300 hover:text-emerald-500 transition"
                        title="Click to manually edit the transcript"
                    >
                        <FileText className="w-4 h-4 mr-1" /> Quick Edit
                    </button>
                </div>
                <textarea
                    id="transcript-textarea"
                    value={isProcessing ? "Sending file to backend for transcription... This may take a moment." : finalTranscript}
                    onChange={(e) => setFinalTranscript(e.target.value)}
                    placeholder="Transcript will appear here after recording or file processing."
                    rows={10}
                    className={`w-full p-4 text-lg bg-gray-50 dark:bg-gray-900 border-2 rounded-xl focus:outline-none transition-all duration-300 resize-none text-gray-900 dark:text-gray-200 ${
                        isProcessing ? 'border-lime-400 shadow-md ring-2 ring-lime-200' : 'border-gray-300 dark:border-gray-600'
                    }`}
                    aria-label="Transcription output area"
                />
                {isProcessing && (
                    <div className="absolute top-10 right-2 p-1.5 rounded-full bg-red-500 text-white flex items-center shadow-lg animate-pulse">
                         <Zap className="w-3 h-3" />
                    </div>
                )}
            </div>

            {/* Word Count & Controls */}
            <div className="flex flex-col sm:flex-row justify-between items-center space-y-4 sm:space-y-0">
                {/* Word Count */}
                <p className="text-sm text-gray-500 dark:text-gray-400 font-medium">
                    {wordCount} words • ~{readTime} min read
                </p>

                {/* Controls */}
                <div className="flex w-full sm:w-2/3 md:w-1/2 space-x-2">
                    <button 
                        onClick={clearText}
                        className="w-full flex items-center justify-center py-3 px-2 text-xs font-semibold rounded-lg transition duration-300 border border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 active:scale-[0.98] disabled:opacity-50"
                        disabled={isProcessing}
                    >
                        <RefreshCw className="w-4 h-4 mr-1" /> Clear
                    </button>
                    <button 
                        onClick={downloadSRT} 
                        className="w-full flex items-center justify-center py-3 px-2 text-xs font-semibold rounded-lg transition duration-300 bg-purple-100 dark:bg-purple-900 border border-purple-300 dark:border-purple-600 text-purple-700 dark:text-purple-300 hover:bg-purple-200 dark:hover:bg-purple-800 active:scale-[0.98] disabled:opacity-50"
                        disabled={isProcessing || !finalTranscript}
                    >
                        <Download className="w-4 h-4 mr-1" /> SRT
                    </button>
                    <button 
                        onClick={downloadTXT}
                        className="w-full flex items-center justify-center py-3 px-2 text-xs font-semibold rounded-lg transition duration-300 bg-blue-100 dark:bg-blue-900 border border-blue-300 dark:border-blue-600 text-blue-700 dark:text-blue-300 hover:bg-blue-200 dark:hover:bg-blue-800 active:scale-[0.98] disabled:opacity-50"
                        disabled={isProcessing || !finalTranscript}
                    >
                        <Download className="w-4 h-4 mr-1" /> TXT
                    </button>
                    <button 
                        onClick={copyToClipboard}
                        className="w-full flex items-center justify-center py-3 px-2 text-xs font-semibold rounded-lg transition duration-300 bg-emerald-100 dark:bg-emerald-900 border border-emerald-300 dark:border-emerald-600 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-200 dark:hover:bg-emerald-800 active:scale-[0.98] disabled:opacity-50"
                        disabled={isProcessing || !finalTranscript}
                    >
                        <Clipboard className="w-4 h-4 mr-1" /> Copy
                    </button>
                </div>
            </div>
            
            <div className='pt-4 text-xs text-center text-gray-400 dark:text-gray-500 border-t border-gray-200 dark:border-gray-700'>
                **Auto-Save Draft:** Your current work is saved every 10 seconds.
            </div>
        </div>
    );

    // --- Conditional Rendering ---
    const renderContent = () => {
        switch (currentPage) {
            case 'home':
                return <HomeContent />;
            case 'history':
                // FIX: Assuming Historypage needs the error state prop
                return <Historypage setError={setError} />; 
            case 'profile':
                // FIX: Assuming ProfilePage needs the theme props
                return <ProfilePage isDark={isDark} toggleDark={toggleDark} />;
            default:
                return <HomeContent />;
        }
    };

    return (
        <div className={`flex min-h-screen font-inter ${isDark ? 'dark' : 'light'}`}>
            <style>{`
                /* Global Theme Toggle for Full Screen */
                body {
                    transition: background-color 0.3s, color 0.3s;
                }
                .dark {
                    background-color: #1f2937; 
                    color: #e5e7eb; 
                }
                .light {
                    background-color: #f9fafb; 
                    color: #1f2937; 
                }
            `}</style>
            
            {/* Left Sidebar (Fixed Width) */}
            <div className="w-1/5 min-w-[200px] max-w-[280px] fixed h-screen z-10">
                <Sidebar 
                    currentPage={currentPage} 
                    onNavigate={handleNavigate} 
                    isDark={isDark}
                    toggleDark={toggleDark}
                />
            </div>

            {/* Main Content Area (Takes remaining space and scrolls) */}
            <main className="flex-1 ml-[200px] max-w-[calc(100%-200px)] lg:ml-[280px] lg:max-w-[calc(100%-280px)] p-8 flex justify-center items-start transition-colors duration-300">
                {renderContent()}
            </main>
        </div>
    );
};

export default FullScreenWebsite;