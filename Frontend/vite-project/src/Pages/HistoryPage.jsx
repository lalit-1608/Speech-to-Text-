import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { Clock, Search, RotateCw, Filter, ListOrdered, ChevronLeft, ChevronRight, Volume2, Mic, Zap } from 'lucide-react';

// --- CONFIGURATION ---
const API_URL = 'http://localhost:8080/api/v1';
const ITEMS_PER_PAGE = 8;
const ACCENT_COLOR_CLASS = 'text-emerald-600'; // Hardcoded for Tailwind safety
const ACCENT_BG_CLASS = 'bg-emerald-500 hover:bg-emerald-600';
const ACCENT_BORDER_CLASS = 'border-emerald-500';

// Simulating the ID of the currently logged-in user.
// (In a real app, this comes from Firebase or JWT and depends on the session)
const MOCK_USER_ID = 'user_samantha_123'; 

// --- MOCK HISTORY DATA ---
// (Data is initially empty so no records show on page load)
const MOCK_HISTORY_DATA = []; 

// --- MOCK API SERVICE (Simulates MongoDB Interaction on Port 8080) ---

const apiClient = {
    // This function now uses the data passed from the component
    fetchHistory: async (filters, currentUserId, currentMockData) => { 
        const url = `${API_URL}/history?search=${filters.search}&type=${filters.type}&sort=${filters.sort}&order=${filters.order}&userId=${currentUserId}`;
        console.log(`Simulating GET request to backend (MongoDB) at ${API_URL}. Fetching history for user: ${currentUserId}`);
        
        // Simulate network delay for loading state
        await new Promise(resolve => setTimeout(resolve, 800)); 

        let results = currentMockData.slice(); // Get data from ref and create a copy

        // 1. Filter by specific User ID (Simulates MongoDB query)
        results = results.filter(item => item.userId === currentUserId);

        // 2. Filtering by Type
        if (filters.type && filters.type !== 'All') {
            results = results.filter(item => item.type === filters.type);
        }

        // 3. Filtering by Search
        if (filters.search) {
            const searchTerm = filters.search.toLowerCase();
            results = results.filter(item => 
                item.title.toLowerCase().includes(searchTerm) || 
                item.tags.some(tag => tag.toLowerCase().includes(searchTerm))
            );
        }

        // 4. Sorting
        results.sort((a, b) => {
            if (filters.sort === 'date') {
                return filters.order === 'desc' ? b.timestamp - a.timestamp : a.timestamp - b.timestamp;
            }
            if (filters.sort === 'title') {
                const comparison = a.title.localeCompare(b.title);
                return filters.order === 'desc' ? comparison * -1 : comparison;
            }
            return 0;
        });

        // Simulating returning data array
        return results;
    },
};

// --- Sub-Components ---

const HistoryItem = ({ item }) => (
    <div className="flex items-center justify-between p-4 bg-white dark:bg-gray-700 rounded-xl shadow-sm hover:shadow-md transition duration-200 border border-gray-100 dark:border-gray-600">
        <div className="flex items-center space-x-4 min-w-0">
            {item.type === 'TTS' ? (
                <Volume2 className={`w-6 h-6 flex-shrink-0 ${ACCENT_COLOR_CLASS}`} />
            ) : (
                <Mic className="w-6 h-6 flex-shrink-0 text-yellow-500" />
            )}
            <div className="min-w-0">
                <p className="font-semibold truncate text-gray-900 dark:text-white">{item.title}</p>
                <div className="flex items-center space-x-2 text-sm text-gray-500 dark:text-gray-400 mt-1">
                    <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${item.type === 'TTS' ? 'bg-emerald-100 text-emerald-600' : 'bg-yellow-100 text-yellow-600'}`}>
                        {item.type}
                    </span>
                    <span>{item.length}</span>
                    <span>&bull;</span>
                    <span>{new Date(item.timestamp).toLocaleDateString()}</span>
                </div>
            </div>
        </div>
        <div className="flex space-x-3 flex-shrink-0">
            <button className={`p-2 rounded-lg text-sm font-medium border border-gray-300 dark:border-gray-500 text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-gray-600 transition`}>
                <span className="hidden sm:inline">Download</span>
            </button>
            <button className={`p-2 rounded-lg text-sm font-medium border ${ACCENT_BORDER_CLASS} ${ACCENT_COLOR_CLASS} hover:bg-emerald-50 dark:hover:bg-gray-600 transition`}>
                <span className="hidden sm:inline">Details</span>
            </button>
        </div>
    </div>
);


// --- MAIN COMPONENT ---
const HistoryPage = () => {
    const [historyData, setHistoryData] = useState([]);
    const [isLoading, setIsLoading] = useState(false);
    const [currentPage, setCurrentPage] = useState(1);
    const [filters, setFilters] = useState({
        search: '',
        type: 'All', // 'All', 'TTS', 'STT'
        sort: 'date', // 'date', 'title'
        order: 'desc', // 'asc', 'desc'
    });

    // Mutable reference to hold the mock data created during the session.
    const mockDataRef = React.useRef([]); // Ref to store records created during the session

    const totalPages = Math.ceil(historyData.length / ITEMS_PER_PAGE);

    // Helper to generate unique IDs
    const generateId = () => `h${Math.floor(Math.random() * 10000)}`;

    // Filtered/Sorted Data Fetcher (MOVED UP FOR CORRECT INITIALIZATION ORDER)
    // (Ensures this is defined before being called by other functions)
    const loadHistory = useCallback(async () => {
        setIsLoading(true);
        try {
            // Pass the mutable reference data list to the API client for filtering/sorting
            const data = await apiClient.fetchHistory(filters, MOCK_USER_ID, mockDataRef.current); 
            setHistoryData(data);
            setCurrentPage(1); // Reset page on new filters
        } catch (error) {
            console.error("Failed to load history:", error);
            // In a real app, display an error message to the user
            setHistoryData([]); 
        } finally {
            setIsLoading(false);
        }
    }, [filters]);

    // NEW FUNCTION: Simulates using a function and storing a record.
    const handleSimulateRecording = useCallback(() => {
        const isTTS = Math.random() > 0.5;
        const newRecord = {
            id: generateId(),
            type: isTTS ? 'TTS' : 'STT',
            title: isTTS ? `Simulated TTS Clip (${mockDataRef.current.length + 1})` : `Simulated STT Transcript (${mockDataRef.current.length + 1})`,
            length: isTTS ? '0:05' : '0:18',
            timestamp: Date.now(),
            tags: isTTS ? ['Simulated', 'TTS'] : ['Simulated', 'STT'],
            userId: MOCK_USER_ID,
        };

        console.log("Simulating API POST request to save new record:", newRecord);
        // 1. Simulate POST to MongoDB/Backend:
        mockDataRef.current = [newRecord, ...mockDataRef.current]; // Add to the mutable list
        
        // 2. Re-load history to reflect the saved change: 
        loadHistory();
    }, [loadHistory]);

    // Initial load will now fetch from an initially empty mockDataRef.current
    useEffect(() => {
        loadHistory();
    }, [loadHistory]);

    // Pagination logic
    const paginatedData = useMemo(() => {
        const startIndex = (currentPage - 1) * ITEMS_PER_PAGE;
        return historyData.slice(startIndex, startIndex + ITEMS_PER_PAGE);
    }, [historyData, currentPage]);


    const handleFilterChange = useCallback((key, value) => {
        setFilters(prev => ({ ...prev, [key]: value }));
    }, []);

    const handleSortChange = useCallback((newSortKey) => {
        setFilters(prev => {
            // Toggle order if the same sort key is clicked
            const newOrder = prev.sort === newSortKey && prev.order === 'desc' ? 'asc' : 'desc';
            return { ...prev, sort: newSortKey, order: newOrder };
        });
    }, []);

    const getSortIcon = (key) => {
        if (filters.sort !== key) return null;
        return filters.order === 'asc' ? ' ↑' : ' ↓';
    };


    return (
        <div className="min-h-screen bg-gray-50 dark:bg-gray-900 text-gray-800 p-4 sm:p-8 flex justify-center font-inter">
            <style>{`
                /* Ensure Inter font is used and fix dynamic class issue with explicit inclusion */
                .font-inter { font-family: 'Inter', sans-serif; }
                .text-emerald-600, .bg-emerald-500, .hover\:bg-emerald-600, .border-emerald-500, .bg-emerald-100, .text-yellow-500, .bg-yellow-100, .text-yellow-600 {}
            `}</style>
            
            <div className="w-full max-w-6xl space-y-8">
                
                {/* Header */}
                <header className="text-center mb-8 pt-4">
                    <h1 className={`text-4xl font-black tracking-tight flex items-center justify-center ${ACCENT_COLOR_CLASS}`}>
                        <Clock className="w-8 h-8 mr-3" />
                        Transcription & Generation History
                    </h1>
                   
                </header>

                {/* --- Advanced Filter and Search Bar --- */}
                <div className="bg-white dark:bg-gray-800 p-4 rounded-xl shadow-lg border border-gray-100 dark:border-gray-700 space-y-4">
                    
                    {/* NEW: Simulate Button */}
                    <button 
                        onClick={handleSimulateRecording} 
                        className={`w-full flex items-center justify-center py-3 px-4 text-lg font-bold rounded-xl transition duration-300 transform shadow-md ${ACCENT_BG_CLASS} text-white active:scale-[0.99]`}
                    >
                        <Zap className="w-5 h-5 mr-2" /> Simulate New Recording (STT/TTS)
                    </button>
                    
                    {/* Search Input */}
                    <div className="relative">
                        <Search className={`w-5 h-5 absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 ${ACCENT_COLOR_CLASS}`} />
                        <input
                            type="text"
                            placeholder="Search by title or tags..."
                            value={filters.search}
                            onChange={(e) => handleFilterChange('search', e.target.value)}
                            className="w-full p-3 pl-10 pr-4 bg-gray-50 dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-xl text-gray-900 dark:text-white focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 transition-all"
                        />
                    </div>

                    <div className="flex flex-col sm:flex-row space-y-3 sm:space-y-0 sm:space-x-4">
                        
                        {/* Type Filter */}
                        <div className="flex-1">
                            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1 flex items-center"><Filter className="w-4 h-4 mr-1" /> Type</label>
                            <select
                                value={filters.type}
                                onChange={(e) => handleFilterChange('type', e.target.value)}
                                className="w-full p-3 bg-white dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-xl text-gray-900 dark:text-white appearance-none focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 transition-all"
                            >
                                <option value="All">All Types</option>
                                <option value="STT">Speech-to-Text</option>
                                <option value="TTS">Text-to-Speech</option>
                            </select>
                        </div>
                        
                        {/* Sort Controls */}
                        <div className="flex-1">
                            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1 flex items-center"><ListOrdered className="w-4 h-4 mr-1" /> Sort By</label>
                            <div className="flex space-x-2 h-[46px]">
                                <button
                                    onClick={() => handleSortChange('date')}
                                    className={`flex-1 p-2 rounded-xl text-sm font-semibold transition ${filters.sort === 'date' ? `${ACCENT_BG_CLASS} text-white` : 'bg-gray-100 dark:bg-gray-700 hover:bg-gray-200 dark:hover:bg-gray-600'}`}
                                >
                                    Date{getSortIcon('date')}
                                </button>
                                <button
                                    onClick={() => handleSortChange('title')}
                                    className={`flex-1 p-2 rounded-xl text-sm font-semibold transition ${filters.sort === 'title' ? `${ACCENT_BG_CLASS} text-white` : 'bg-gray-100 dark:bg-gray-700 hover:bg-gray-200 dark:hover:bg-gray-600'}`}
                                >
                                    Title{getSortIcon('title')}
                                </button>
                            </div>
                        </div>

                    </div>
                </div>

                {/* --- History List Results --- */}
                
                {isLoading ? (
                    <div className="p-10 text-center bg-white dark:bg-gray-800 rounded-xl shadow-lg">
                        <RotateCw className={`w-8 h-8 mx-auto animate-spin ${ACCENT_COLOR_CLASS}`} />
                        <p className="mt-4 text-lg text-gray-600 dark:text-gray-400">Fetching results from MongoDB on port 8080...</p>
                    </div>
                ) : historyData.length === 0 ? (
                    <div className="p-10 text-center bg-white dark:bg-gray-800 rounded-xl shadow-lg">
                        <p className="text-xl font-semibold text-gray-700 dark:text-gray-300">No History Found</p>
                        <p className="mt-2 text-gray-500 dark:text-gray-400">Click **Simulate New Recording** above to create your first entry!</p>
                    </div>
                ) : (
                    <div className="space-y-4">
                        <p className="text-sm font-medium text-gray-600 dark:text-gray-400">Showing {Math.min(ITEMS_PER_PAGE, paginatedData.length)} of {historyData.length} results</p>
                        {paginatedData.map(item => (
                            <HistoryItem key={item.id} item={item} />
                        ))}
                    </div>
                )}
                
                {/* --- Pagination Controls --- */}
                {historyData.length > ITEMS_PER_PAGE && (
                    <div className="flex justify-center items-center space-x-4 pt-4">
                        <button
                            onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
                            disabled={currentPage === 1 || isLoading}
                            className={`p-2 rounded-full transition disabled:opacity-50 disabled:cursor-not-allowed ${ACCENT_COLOR_CLASS} hover:bg-emerald-50 dark:hover:bg-gray-700`}
                        >
                            <ChevronLeft className="w-6 h-6" />
                        </button>
                        
                        <span className="text-lg font-semibold text-gray-700 dark:text-gray-300">
                            Page {currentPage} of {totalPages}
                        </span>

                        <button
                            onClick={() => setCurrentPage(prev => Math.min(totalPages, prev + 1))}
                            disabled={currentPage === totalPages || isLoading}
                            className={`p-2 rounded-full transition disabled:opacity-50 disabled:cursor-not-allowed ${ACCENT_COLOR_CLASS} hover:bg-emerald-50 dark:hover:bg-gray-700`}
                        >
                            <ChevronRight className="w-6 h-6" />
                        </button>
                    </div>
                )}
                
            </div>
        </div>
    );
};

export default HistoryPage;
