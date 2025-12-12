import React, { useState } from 'react';
import { X, Sparkles, Loader2, ArrowRight, Check, Save, RefreshCcw, FolderOpen, Link as LinkIcon } from 'lucide-react';
import { enrichBookmarkData, generateBookmarkVisual } from '../services/geminiService';
import { Bookmark } from '../types';

interface AddBookmarkModalProps {
  onClose: () => void;
  onSave: (bookmark: Bookmark) => void;
  initialData?: Bookmark | null;
  existingFolders: string[];
}

type ModalStep = 'INPUT' | 'PROCESSING' | 'REVIEW' | 'SUCCESS';

export const AddBookmarkModal: React.FC<AddBookmarkModalProps> = ({ onClose, onSave, initialData, existingFolders }) => {
  const [step, setStep] = useState<ModalStep>(initialData ? 'REVIEW' : 'INPUT');
  const [url, setUrl] = useState(initialData?.url || '');
  const [processingStatus, setProcessingStatus] = useState('Initializing...');
  const [error, setError] = useState<string | null>(null);

  // Form Data for Review Step
  const [formData, setFormData] = useState({
    title: initialData?.title || '',
    description: initialData?.description || '',
    tags: initialData?.tags.join(', ') || '',
    folder: initialData?.folder || '',
    visualBase64: initialData?.visualBase64 || null as string | null
  });

  const handleProcess = async (e?: React.FormEvent) => {
    if (e) e.preventDefault(); // Stop native form submission
    
    if (!url.trim()) return;

    try {
      setStep('PROCESSING');
      setError(null);

      // Step 1: Text Analysis
      setProcessingStatus('Reading website content...');
      const details = await enrichBookmarkData(url);
      
      // Step 2: Visual Generation
      setProcessingStatus('Creating visual identity...');
      const visual = await generateBookmarkVisual(details.title, details.description);

      // Prepare data for review
      setFormData({
        title: details.title,
        description: details.description,
        tags: details.tags.join(', '),
        folder: '', // Default to empty, user can select
        visualBase64: visual,
      });

      // Transition to Review
      setStep('REVIEW');
      
    } catch (err) {
      console.error(err);
      setError("We couldn't analyze that link. Please try again.");
      setStep('INPUT');
    }
  };

  const handleSave = () => {
    const tagsArray = formData.tags
      .split(',')
      .map(t => t.trim())
      .filter(t => t.length > 0);

    const newBookmark: Bookmark = {
      id: initialData?.id || crypto.randomUUID(),
      url,
      title: formData.title,
      description: formData.description,
      tags: tagsArray,
      folder: formData.folder.trim() || undefined,
      visualBase64: formData.visualBase64,
      createdAt: initialData?.createdAt || Date.now(),
    };

    onSave(newBookmark);
    setStep('SUCCESS');
    
    // Auto close after success animation
    setTimeout(() => {
      onClose();
    }, 1200);
  };

  const handleRegenerateImage = async () => {
    if (!formData.title) return;
    try {
        const oldVisual = formData.visualBase64;
        setFormData(prev => ({ ...prev, visualBase64: null })); // Show loading state in image area
        const newVisual = await generateBookmarkVisual(formData.title, formData.description);
        setFormData(prev => ({ ...prev, visualBase64: newVisual || oldVisual }));
    } catch (e) {
        console.error("Failed to regenerate", e);
    }
  };

  if (step === 'SUCCESS') {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 dark:bg-black/80 backdrop-blur-sm">
        <div className="bg-white dark:bg-slate-900 border border-green-500/50 rounded-2xl p-12 flex flex-col items-center animate-in zoom-in-95 shadow-2xl">
          <div className="w-20 h-20 bg-green-500/20 text-green-500 rounded-full flex items-center justify-center mb-6">
            <Check size={40} />
          </div>
          <h2 className="text-2xl font-bold text-slate-900 dark:text-white mb-2">Saved to Memory</h2>
          <p className="text-slate-500 dark:text-slate-400">Your bookmark has been updated.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 dark:bg-black/70 backdrop-blur-sm animate-in fade-in duration-200">
      <div 
        className={`w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-2xl shadow-2xl overflow-hidden transition-all duration-300
        ${step === 'REVIEW' ? 'max-w-4xl' : 'max-w-lg'}`}
      >
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-100 dark:border-slate-800 flex justify-between items-center bg-slate-50/50 dark:bg-slate-900/50">
          <h2 className="text-lg font-semibold text-slate-800 dark:text-slate-200 flex items-center gap-2">
            <Sparkles size={18} className="text-purple-500 dark:text-purple-400" />
            {step === 'REVIEW' && initialData ? 'Edit Bookmark' : step === 'REVIEW' ? 'Review & Edit' : 'Add New Bookmark'}
          </h2>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-800 dark:hover:text-white transition-colors p-1 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-full">
            <X size={20} />
          </button>
        </div>

        <div className="p-6">
          {/* STEP 1: INPUT */}
          {step === 'INPUT' && (
            <form onSubmit={handleProcess} className="flex flex-col gap-6">
              <div>
                <label className="block text-sm font-medium text-slate-500 dark:text-slate-400 mb-2">Paste Link</label>
                <input
                  type="url"
                  value={url}
                  onChange={(e) => setUrl(e.target.value)}
                  placeholder="https://..."
                  className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-4 py-4 text-slate-900 dark:text-white placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-purple-500/50 focus:border-purple-500 transition-all text-lg"
                  required
                  autoFocus
                />
              </div>

              {error && (
                <div className="p-4 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-900/50 rounded-xl text-red-600 dark:text-red-300 text-sm">
                  {error}
                </div>
              )}

              <button
                type="submit"
                className="w-full bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-500 hover:to-purple-500 text-white font-semibold py-4 rounded-xl flex items-center justify-center gap-2 transition-all shadow-lg shadow-purple-900/20"
              >
                <span>Analyze with AI</span>
                <ArrowRight size={20} />
              </button>
            </form>
          )}

          {/* STEP 2: PROCESSING */}
          {step === 'PROCESSING' && (
            <div className="py-12 flex flex-col items-center justify-center text-center">
              <div className="relative mb-8">
                <div className="absolute inset-0 bg-purple-500/20 blur-xl rounded-full animate-pulse" />
                <Loader2 size={48} className="text-purple-500 dark:text-purple-400 animate-spin relative z-10" />
              </div>
              <h3 className="text-xl font-medium text-slate-900 dark:text-white mb-2">Analyzing Link...</h3>
              <p className="text-slate-500 dark:text-slate-400 animate-pulse">{processingStatus}</p>
            </div>
          )}

          {/* STEP 3: REVIEW */}
          {step === 'REVIEW' && (
            <div className="flex flex-col lg:flex-row gap-8">
              {/* Left: Visual Preview */}
              <div className="w-full lg:w-1/3 flex flex-col gap-3">
                <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">Generated Cover</label>
                <div className="aspect-square w-full bg-slate-100 dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 overflow-hidden relative group">
                  {formData.visualBase64 ? (
                    <img 
                      src={formData.visualBase64} 
                      alt="Preview" 
                      className="w-full h-full object-cover" 
                    />
                  ) : (
                    <div className="w-full h-full flex flex-col items-center justify-center text-slate-400 dark:text-slate-500 gap-2">
                       <Loader2 size={24} className="animate-spin text-purple-400" />
                       <span className="text-xs">Generating...</span>
                    </div>
                  )}
                  
                  {/* Regenerate Overlay */}
                  <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                      <button 
                        type="button"
                        onClick={handleRegenerateImage}
                        className="flex items-center gap-2 bg-white/10 hover:bg-white/20 text-white px-4 py-2 rounded-lg backdrop-blur-md transition-all border border-white/10"
                      >
                          <RefreshCcw size={16} />
                          <span>Redraw</span>
                      </button>
                  </div>
                </div>
                <p className="text-xs text-slate-400 dark:text-slate-500 text-center">
                  Powered by Gemini Flash Image
                </p>
              </div>

              {/* Right: Metadata Editor */}
              <div className="flex-1 flex flex-col gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-1">Title</label>
                  <input
                    type="text"
                    value={formData.title}
                    onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                    className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg px-4 py-2.5 text-slate-900 dark:text-white focus:border-purple-500 focus:ring-1 focus:ring-purple-500 outline-none transition-all"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-1">URL</label>
                  <div className="relative">
                    <input
                      type="url"
                      value={url}
                      onChange={(e) => setUrl(e.target.value)}
                      className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg px-4 py-2.5 pl-9 text-slate-600 dark:text-slate-300 focus:border-purple-500 focus:ring-1 focus:ring-purple-500 outline-none transition-all font-mono text-sm"
                    />
                    <div className="absolute left-3 top-2.5 pointer-events-none">
                      <LinkIcon size={14} className="text-slate-400 dark:text-slate-500" />
                    </div>
                  </div>
                </div>

                <div className="flex-1">
                  <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-1">Description</label>
                  <textarea
                    value={formData.description}
                    onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                    className="w-full h-24 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg px-4 py-3 text-slate-600 dark:text-slate-300 focus:border-purple-500 focus:ring-1 focus:ring-purple-500 outline-none transition-all resize-none leading-relaxed"
                  />
                </div>

                <div className="flex gap-4">
                   <div className="flex-1">
                      <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-1">Folder (Optional)</label>
                      <div className="relative">
                        <input
                          type="text"
                          list="folders-list"
                          value={formData.folder}
                          onChange={(e) => setFormData({ ...formData, folder: e.target.value })}
                          placeholder="e.g. Work, Inspiration"
                          className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg px-4 py-2.5 text-slate-900 dark:text-white focus:border-purple-500 focus:ring-1 focus:ring-purple-500 outline-none transition-all"
                        />
                        <div className="absolute right-3 top-2.5 pointer-events-none">
                           <FolderOpen size={16} className="text-slate-400 dark:text-slate-500" />
                        </div>
                        <datalist id="folders-list">
                            {existingFolders.map(f => <option key={f} value={f} />)}
                        </datalist>
                      </div>
                   </div>

                   <div className="flex-1">
                      <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-1">Tags</label>
                      <div className="relative">
                        <input
                          type="text"
                          value={formData.tags}
                          onChange={(e) => setFormData({ ...formData, tags: e.target.value })}
                          className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg px-4 py-2.5 text-slate-600 dark:text-slate-300 focus:border-purple-500 focus:ring-1 focus:ring-purple-500 outline-none transition-all"
                        />
                         <div className="absolute right-3 top-2.5 pointer-events-none">
                           <Sparkles size={16} className="text-purple-500 opacity-50" />
                        </div>
                      </div>
                   </div>
                </div>
                <p className="text-xs text-slate-500">Separate tags with commas</p>

                <div className="mt-4 flex gap-3">
                    {!initialData && (
                        <button 
                            onClick={() => setStep('INPUT')}
                            className="px-6 py-3 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-500 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 font-medium transition-colors"
                        >
                            Back
                        </button>
                    )}
                    <button 
                        onClick={handleSave}
                        className="flex-1 bg-green-600 hover:bg-green-500 text-white font-semibold py-3 rounded-xl flex items-center justify-center gap-2 transition-all shadow-lg shadow-green-900/20 active:scale-95"
                    >
                        <Save size={18} />
                        {initialData ? 'Update Bookmark' : 'Confirm & Save'}
                    </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};