import React, { useState, useEffect, useMemo } from 'react';
import { Bookmark, ViewMode } from './types';
import { Plus, Search, BrainCircuit, LayoutGrid, List as ListIcon, Trash2, Loader2, Folder, Hash, Sun, Moon } from 'lucide-react';
import { BookmarkCard, BookmarkRow } from './components/BookmarkCard';
import { AddBookmarkModal } from './components/AddBookmarkModal';
import { semanticSearch } from './services/geminiService';
import { getAllBookmarks, saveBookmarkToDB, deleteBookmarkFromDB, migrateFromLocalStorage } from './services/dbService';

// Color palette for folder styling
const FOLDER_THEMES = [
  { name: 'blue', border: 'border-blue-500', bg: 'bg-blue-500', text: 'text-blue-500', softBg: 'bg-blue-500/10' },
  { name: 'purple', border: 'border-purple-500', bg: 'bg-purple-500', text: 'text-purple-500', softBg: 'bg-purple-500/10' },
  { name: 'emerald', border: 'border-emerald-500', bg: 'bg-emerald-500', text: 'text-emerald-500', softBg: 'bg-emerald-500/10' },
  { name: 'amber', border: 'border-amber-500', bg: 'bg-amber-500', text: 'text-amber-500', softBg: 'bg-amber-500/10' },
  { name: 'rose', border: 'border-rose-500', bg: 'bg-rose-500', text: 'text-rose-500', softBg: 'bg-rose-500/10' },
  { name: 'cyan', border: 'border-cyan-500', bg: 'bg-cyan-500', text: 'text-cyan-500', softBg: 'bg-cyan-500/10' },
  { name: 'indigo', border: 'border-indigo-500', bg: 'bg-indigo-500', text: 'text-indigo-500', softBg: 'bg-indigo-500/10' },
  { name: 'orange', border: 'border-orange-500', bg: 'bg-orange-500', text: 'text-orange-500', softBg: 'bg-orange-500/10' },
];

const getFolderTheme = (folderName: string) => {
  if (folderName === 'Unsorted') return { border: 'border-slate-400 dark:border-slate-600', bg: 'bg-slate-500 dark:bg-slate-600', text: 'text-slate-500 dark:text-slate-400', softBg: 'bg-slate-200 dark:bg-slate-800' };
  let hash = 0;
  for (let i = 0; i < folderName.length; i++) {
    hash = folderName.charCodeAt(i) + ((hash << 5) - hash);
  }
  return FOLDER_THEMES[Math.abs(hash) % FOLDER_THEMES.length];
};

type Theme = 'dark' | 'light';

export default function App() {
  const [bookmarks, setBookmarks] = useState<Bookmark[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingBookmark, setEditingBookmark] = useState<Bookmark | null>(null);

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedFolder, setSelectedFolder] = useState<string>('All');
  
  const [aiSearchResults, setAiSearchResults] = useState<string[] | null>(null);
  const [isAiSearching, setIsAiSearching] = useState(false);
  const [viewMode, setViewMode] = useState<ViewMode>(ViewMode.GRID);

  // Theme State
  const [theme, setTheme] = useState<Theme>(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('theme') as Theme;
      if (saved) return saved;
      return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
    }
    return 'dark';
  });

  // Apply Theme
  useEffect(() => {
    const root = window.document.documentElement;
    root.classList.remove('light', 'dark');
    root.classList.add(theme);
    localStorage.setItem('theme', theme);
  }, [theme]);

  const toggleTheme = () => {
    setTheme(prev => prev === 'dark' ? 'light' : 'dark');
  };

  // Initial Load & Migration
  useEffect(() => {
    const initData = async () => {
      try {
        await migrateFromLocalStorage();
        const data = await getAllBookmarks();
        setBookmarks(data);
      } catch (e) {
        console.error("Failed to initialize database:", e);
      } finally {
        setIsLoading(false);
      }
    };
    initData();
  }, []);

  const handleSaveBookmark = async (bookmark: Bookmark) => {
    const isUpdate = bookmarks.some(b => b.id === bookmark.id);
    if (isUpdate) {
        setBookmarks(prev => prev.map(b => b.id === bookmark.id ? bookmark : b));
    } else {
        setBookmarks(prev => [bookmark, ...prev]);
    }
    try {
      await saveBookmarkToDB(bookmark);
    } catch (e) {
      console.error("Failed to save bookmark to DB:", e);
    }
  };

  const handleEditBookmark = (bookmark: Bookmark) => {
    setEditingBookmark(bookmark);
    setIsModalOpen(true);
  };

  const handleCloseModal = () => {
    setIsModalOpen(false);
    setEditingBookmark(null);
  };

  const handleDeleteBookmark = async (id: string) => {
    setBookmarks(prev => prev.filter(b => b.id !== id));
    try {
      await deleteBookmarkFromDB(id);
    } catch (e) {
      console.error("Failed to delete bookmark:", e);
    }
  };

  const handleAiSearch = async () => {
    if (!searchQuery.trim()) return;
    setIsAiSearching(true);
    try {
      const ids = await semanticSearch(searchQuery, bookmarks);
      setAiSearchResults(ids);
    } catch (e) {
      console.error(e);
    } finally {
      setIsAiSearching(false);
    }
  };

  const clearSearch = () => {
    setSearchQuery('');
    setAiSearchResults(null);
  };

  const uniqueFolders = useMemo(() => {
    const folders = new Set<string>();
    bookmarks.forEach(b => {
      if (b.folder && b.folder.trim().length > 0) {
        folders.add(b.folder.trim());
      }
    });
    return Array.from(folders).sort();
  }, [bookmarks]);

  // Filter bookmarks first
  const filteredBookmarks = useMemo(() => {
    let result = bookmarks;

    if (aiSearchResults) {
      result = aiSearchResults
        .map(id => bookmarks.find(b => b.id === id))
        .filter((b): b is Bookmark => !!b);
    } else if (searchQuery) {
      const lowerQ = searchQuery.toLowerCase();
      result = bookmarks.filter(b => 
        b.title.toLowerCase().includes(lowerQ) || 
        b.description.toLowerCase().includes(lowerQ) ||
        b.tags.some(t => t.toLowerCase().includes(lowerQ)) ||
        b.url.toLowerCase().includes(lowerQ)
      );
    }

    if (selectedFolder !== 'All') {
      if (selectedFolder === 'Unsorted') {
         result = result.filter(b => !b.folder || !b.folder.trim());
      } else {
         result = result.filter(b => b.folder === selectedFolder);
      }
    }

    return result;
  }, [bookmarks, searchQuery, aiSearchResults, selectedFolder]);

  // Group filtered bookmarks by folder for display
  const groupedView = useMemo(() => {
    const groups: Record<string, Bookmark[]> = {};
    
    filteredBookmarks.forEach(bm => {
      const folderName = bm.folder && bm.folder.trim() ? bm.folder.trim() : 'Unsorted';
      if (!groups[folderName]) groups[folderName] = [];
      groups[folderName].push(bm);
    });

    const sortedGroups = Object.keys(groups).sort((a, b) => {
      if (a === 'Unsorted') return 1;
      if (b === 'Unsorted') return -1;
      return a.localeCompare(b);
    });

    return sortedGroups.map(name => ({
      name,
      bookmarks: groups[name],
      theme: getFolderTheme(name)
    }));
  }, [filteredBookmarks]);


  if (isLoading) {
    return (
      <div className="min-h-screen bg-slate-50 dark:bg-[#0f172a] flex items-center justify-center">
        <div className="flex flex-col items-center gap-4">
          <Loader2 size={40} className="text-purple-500 animate-spin" />
          <p className="text-slate-500 dark:text-slate-400">Loading your mind...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-[#0f172a] text-slate-900 dark:text-slate-200 transition-colors duration-300">
      
      {/* Background */}
      <div className="fixed top-0 left-0 w-full h-full overflow-hidden pointer-events-none z-0">
        <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] bg-purple-300/20 dark:bg-purple-900/20 rounded-full blur-[128px]" />
        <div className="absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] bg-indigo-300/20 dark:bg-indigo-900/20 rounded-full blur-[128px]" />
      </div>

      {/* Header */}
      <header className="relative z-50 border-b border-slate-200 dark:border-slate-800/50 bg-white/70 dark:bg-slate-900/50 backdrop-blur-md sticky top-0 transition-colors duration-300">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3 md:py-0 md:h-20 flex flex-col md:flex-row items-center gap-4 md:justify-between">
          
          {/* Logo & Mobile Actions */}
          <div className="w-full md:w-auto flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 bg-gradient-to-br from-indigo-500 to-purple-600 rounded-lg flex items-center justify-center shadow-lg shadow-purple-500/20">
                <BrainCircuit className="text-white" size={18} />
              </div>
              <h1 className="text-xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-slate-900 to-slate-500 dark:from-white dark:to-slate-400 tracking-tight">
                MindMark
              </h1>
            </div>

            {/* Mobile Only Actions */}
            <div className="flex md:hidden items-center gap-2">
                <button
                    onClick={toggleTheme}
                    className="p-2 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:text-purple-500 dark:hover:text-purple-400 transition-colors"
                >
                    {theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
                </button>
                <button
                    onClick={() => {
                        setEditingBookmark(null);
                        setIsModalOpen(true);
                    }}
                    className="p-2 bg-slate-900 dark:bg-white text-white dark:text-slate-900 rounded-lg"
                >
                    <Plus size={18} />
                </button>
            </div>
          </div>

          {/* Search Bar - Center on Desktop, Row 2 on Mobile */}
          <div className="w-full md:flex-1 md:max-w-xl flex items-center gap-2">
            <div className="relative flex-1 group">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-purple-500 transition-colors" size={16} />
                <input
                    type="text"
                    placeholder="Search or ask AI..."
                    value={searchQuery}
                    onChange={(e) => {
                        setSearchQuery(e.target.value);
                        if (e.target.value === '') setAiSearchResults(null);
                    }}
                    onKeyDown={(e) => {
                        if (e.key === 'Enter') handleAiSearch();
                    }}
                    className="w-full bg-slate-100 dark:bg-slate-800/50 border-none rounded-xl py-2.5 pl-10 pr-8 text-sm text-slate-900 dark:text-white placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-purple-500/50 transition-all"
                />
                {searchQuery && (
                    <button 
                        onClick={clearSearch}
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-300"
                    >
                        <Trash2 size={14} />
                    </button>
                )}
            </div>
            
            <button
                onClick={handleAiSearch}
                disabled={!searchQuery || isAiSearching}
                className={`
                    flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl font-semibold text-sm transition-all whitespace-nowrap
                    ${!searchQuery || isAiSearching 
                    ? 'bg-slate-200 dark:bg-slate-800 text-slate-400 dark:text-slate-500 cursor-not-allowed' 
                    : 'bg-gradient-to-br from-purple-600 to-indigo-600 text-white hover:shadow-md hover:shadow-purple-500/25 active:scale-95'}
                `}
            >
                {isAiSearching ? (
                    <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                ) : (
                    <SparklesIcon />
                )}
                <span className="hidden sm:inline">AI Search</span>
            </button>
          </div>

          {/* Desktop Actions */}
          <div className="hidden md:flex items-center gap-3">
             {/* Theme Toggle */}
             <button
                onClick={toggleTheme}
                className="p-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:text-purple-500 dark:hover:text-purple-400 transition-colors"
             >
                {theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
             </button>

             {/* View Mode */}
             <div className="flex bg-slate-100 dark:bg-slate-800/50 rounded-xl p-1 border border-slate-200 dark:border-slate-700/50">
               <button 
                onClick={() => setViewMode(ViewMode.GRID)}
                className={`p-1.5 rounded-lg transition-all ${viewMode === ViewMode.GRID ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-sm' : 'text-slate-400 hover:text-slate-600 dark:hover:text-slate-200'}`}
               >
                 <LayoutGrid size={16} />
               </button>
               <button 
                onClick={() => setViewMode(ViewMode.LIST)}
                className={`p-1.5 rounded-lg transition-all ${viewMode === ViewMode.LIST ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-sm' : 'text-slate-400 hover:text-slate-600 dark:hover:text-slate-200'}`}
               >
                 <ListIcon size={16} />
               </button>
             </div>

            <button
              onClick={() => {
                setEditingBookmark(null);
                setIsModalOpen(true);
              }}
              className="flex items-center gap-2 bg-slate-900 dark:bg-white text-white dark:text-slate-900 hover:bg-slate-700 dark:hover:bg-slate-200 px-4 py-2.5 rounded-xl font-semibold transition-all shadow-lg shadow-black/5 dark:shadow-white/5 active:scale-95 text-sm"
            >
              <Plus size={18} />
              <span>Add</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        
        {/* Filter Section (Folder Navigation) */}
        <div className="flex items-center gap-2 overflow-x-auto pb-4 mb-4 scrollbar-thin">
               <button
                  onClick={() => setSelectedFolder('All')}
                  className={`
                    px-4 py-2 rounded-lg text-sm font-medium transition-all whitespace-nowrap flex items-center gap-2 border
                    ${selectedFolder === 'All' 
                      ? 'bg-slate-900 dark:bg-white text-white dark:text-slate-900 border-transparent' 
                      : 'bg-transparent text-slate-500 dark:text-slate-400 border-transparent hover:bg-slate-100 dark:hover:bg-slate-800'}
                  `}
               >
                 All
               </button>
               {uniqueFolders.map(folder => {
                 const theme = getFolderTheme(folder);
                 const isSelected = selectedFolder === folder;

                 return (
                   <button
                     key={folder}
                     onClick={() => setSelectedFolder(folder)}
                     className={`
                       px-4 py-2 rounded-lg text-sm font-medium transition-all whitespace-nowrap flex items-center gap-2 border
                       ${isSelected 
                         ? `${theme.bg} text-white border-transparent` 
                         : `bg-white dark:bg-slate-800/50 ${theme.text} hover:bg-slate-50 dark:hover:bg-slate-800 border-slate-200 dark:border-slate-800`}
                     `}
                   >
                     <Folder size={14} />
                     {folder}
                   </button>
                 );
               })}
        </div>

        {/* Results Info */}
        {(aiSearchResults || searchQuery) && (
            <div className="mb-8 flex items-center justify-between bg-white/50 dark:bg-slate-900/50 p-4 rounded-xl border border-slate-200 dark:border-slate-800 backdrop-blur-sm">
               <div className="flex items-center gap-2">
                 <Search size={16} className="text-purple-500 dark:text-purple-400" />
                 <span className="text-slate-600 dark:text-slate-300">
                   {aiSearchResults ? 'AI Found ' : 'Found '} 
                   <span className="text-slate-900 dark:text-white font-bold">{filteredBookmarks.length}</span> results
                 </span>
               </div>
               <button onClick={clearSearch} className="text-xs text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white underline">Clear Search</button>
            </div>
        )}

        {/* Empty State */}
        {bookmarks.length === 0 && (
          <div className="text-center py-20 opacity-50">
            <div className="inline-block p-6 rounded-full bg-slate-100 dark:bg-slate-800 mb-6">
              <BrainCircuit size={48} className="text-slate-400 dark:text-slate-600" />
            </div>
            <h2 className="text-2xl font-bold text-slate-700 dark:text-slate-300 mb-2">Your mind is empty</h2>
            <p className="text-slate-500">Start by adding some inspiration.</p>
          </div>
        )}

        {/* Grouped Content View */}
        <div className="flex flex-col gap-10">
          {groupedView.map(group => {

            return (
              <div 
                key={group.name} 
                className="animate-in fade-in slide-in-from-bottom-4 duration-500"
              >
                {/* Tab Header */}
                <div className="flex items-end">
                  <div 
                    className={`
                      inline-flex items-center gap-2 px-6 py-2.5 rounded-t-xl font-bold text-sm tracking-wide border-t border-l border-r transition-all duration-200
                      ${group.theme.bg} text-white ${group.theme.border}
                    `}
                  >
                    <Folder size={16} />
                    {group.name}
                    <span className="bg-black/20 px-2 py-0.5 rounded-full text-xs ml-2">
                      {group.bookmarks.length}
                    </span>
                  </div>
                </div>

                {/* Tab Body / Content Area */}
                <div className={`
                  relative p-6 rounded-b-xl rounded-tr-xl border-2 bg-slate-50/50 dark:bg-slate-900/30 backdrop-blur-sm transition-all duration-500
                  ${group.theme.border}
                `}>
                  {viewMode === ViewMode.GRID ? (
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                      {group.bookmarks.map(bm => (
                        <div key={bm.id}>
                          <BookmarkCard 
                            bookmark={bm} 
                            onDelete={handleDeleteBookmark}
                            onEdit={handleEditBookmark}
                            viewMode={ViewMode.GRID}
                          />
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="overflow-hidden rounded-xl border border-slate-200 dark:border-slate-700/50 shadow-sm bg-white dark:bg-slate-900/50">
                      <table className="w-full text-left border-collapse">
                        <thead>
                          <tr className="bg-slate-50 dark:bg-slate-800/80 border-b border-slate-200 dark:border-slate-700">
                            <th className="px-6 py-4 text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Bookmark</th>
                            <th className="px-6 py-4 text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider w-1/3">Description</th>
                            <th className="px-6 py-4 text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Tags</th>
                            <th className="px-6 py-4 text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider text-right">Actions</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                          {group.bookmarks.map(bm => (
                            <BookmarkRow 
                              key={bm.id} 
                              bookmark={bm} 
                              onDelete={handleDeleteBookmark}
                              onEdit={handleEditBookmark}
                            />
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {groupedView.length === 0 && bookmarks.length > 0 && (
           <div className="text-center py-10 text-slate-500 bg-slate-100 dark:bg-slate-800/20 rounded-2xl border border-slate-200 dark:border-slate-700/30">
             <Hash size={32} className="mx-auto mb-2 opacity-50" />
             <p>No bookmarks match your filter.</p>
           </div>
        )}

      </main>

      {isModalOpen && (
        <AddBookmarkModal 
          onClose={handleCloseModal} 
          onSave={handleSaveBookmark}
          initialData={editingBookmark}
          existingFolders={uniqueFolders}
        />
      )}
    </div>
  );
}

// Helper Icon
const SparklesIcon = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
    <path d="M12 2L14.39 8.26L21 9.27L15.5 13.14L17.77 19.46L12 15.6L6.23 19.46L8.5 13.14L3 9.27L9.61 8.26L12 2Z" fill="currentColor" className="opacity-80"/>
  </svg>
);