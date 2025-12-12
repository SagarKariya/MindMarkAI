import React from 'react';
import { Bookmark, ViewMode } from '../types';
import { ExternalLink, Tag, Pencil, Trash2 } from 'lucide-react';

interface BookmarkCardProps {
  bookmark: Bookmark;
  onDelete: (id: string) => void;
  onEdit: (bookmark: Bookmark) => void;
  viewMode?: ViewMode;
}

export const BookmarkCard: React.FC<BookmarkCardProps> = ({ bookmark, onDelete, onEdit, viewMode = ViewMode.GRID }) => {
  const isListView = viewMode === ViewMode.LIST;

  // Render Card View (Grid)
  return (
    <div 
      className={`group relative flex ${isListView ? 'flex-row items-center min-h-[80px]' : 'flex-col'} bg-white dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 rounded-2xl overflow-hidden hover:border-purple-500/50 dark:hover:border-purple-500/50 transition-all duration-300 hover:shadow-2xl hover:shadow-purple-900/10 dark:hover:shadow-purple-900/20 hover:-translate-y-1 backdrop-blur-sm`}
    >
      
      {/* Visual Section - Only in Grid View */}
      {!isListView && (
        <div className="h-48 w-full overflow-hidden bg-slate-100 dark:bg-slate-900 relative">
          {bookmark.visualBase64 ? (
            <img 
              src={bookmark.visualBase64} 
              alt={bookmark.title} 
              className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-110" 
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-slate-100 to-slate-200 dark:from-slate-800 dark:to-slate-900 text-slate-300 dark:text-slate-600">
              <span className="text-4xl font-bold opacity-20 select-none">?</span>
            </div>
          )}
          
          {/* Overlay Gradient */}
          <div className="absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-transparent opacity-0 group-hover:opacity-40 transition-opacity" />
        </div>
      )}

      {/* Content Section */}
      <div className={`flex-1 flex flex-col ${isListView ? 'p-4 pl-6' : 'p-5'}`}>
        <div className="flex justify-between items-start mb-2">
          <div className="flex-1 pr-10">
             <div className="flex items-center gap-2 mb-1">
                <h3 className="text-lg font-bold text-slate-900 dark:text-white line-clamp-1 group-hover:text-purple-600 dark:group-hover:text-purple-400 transition-colors">
                    {bookmark.title}
                </h3>
                <a 
                    href={bookmark.url} 
                    target="_blank" 
                    rel="noopener noreferrer"
                    className="text-slate-400 hover:text-slate-900 dark:hover:text-white transition-colors flex-shrink-0"
                >
                    <ExternalLink size={16} />
                </a>
             </div>
             <p className="text-sm text-slate-600 dark:text-slate-400 line-clamp-2 leading-relaxed">
               {bookmark.description}
             </p>
          </div>
        </div>
        

        <div className={`flex flex-wrap gap-2 ${isListView ? 'mt-1' : 'mt-auto pt-4'}`}>
          {bookmark.tags.slice(0, 3).map((tag, idx) => (
            <span key={idx} className="inline-flex items-center px-2 py-1 rounded-md bg-slate-100 dark:bg-slate-700/50 border border-slate-200 dark:border-slate-600 text-xs text-slate-600 dark:text-slate-300">
              <Tag size={10} className="mr-1" />
              {tag}
            </span>
          ))}
          {bookmark.tags.length > 3 && (
            <span className="text-xs text-slate-500 py-1 px-1">+{bookmark.tags.length - 3}</span>
          )}
        </div>
      </div>

      {/* Quick Actions */}
      <div className={`absolute opacity-0 group-hover:opacity-100 transition-opacity duration-200 flex gap-2 ${isListView ? 'right-4' : 'top-3 right-3'}`}>
        <button 
          onClick={(e) => {
            e.stopPropagation();
            onEdit(bookmark);
          }}
          className="p-2 bg-white/90 dark:bg-slate-700/80 hover:bg-purple-600 hover:text-white text-slate-700 dark:text-white rounded-full shadow-lg backdrop-blur-md transition-colors"
          title="Edit Bookmark"
        >
           <Pencil size={14} />
        </button>
        <button 
          onClick={(e) => {
            e.stopPropagation();
            onDelete(bookmark.id);
          }}
          className="p-2 bg-white/90 dark:bg-red-500/80 hover:bg-red-600 hover:text-white text-red-500 dark:text-white rounded-full shadow-lg backdrop-blur-md transition-colors"
          title="Delete Bookmark"
        >
           <Trash2 size={14} />
        </button>
      </div>
    </div>
  );
};

export const BookmarkRow: React.FC<BookmarkCardProps> = ({ bookmark, onDelete, onEdit }) => {
  return (
    <tr 
      className="group hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors"
    >
      <td className="px-6 py-4 align-top">
        <div className="flex flex-col gap-1 relative pl-6">
            <div className="font-bold text-slate-900 dark:text-white text-base">
                {bookmark.title}
            </div>
            <a 
                href={bookmark.url} 
                target="_blank" 
                rel="noopener noreferrer"
                className="flex items-center gap-1.5 text-xs text-purple-600 dark:text-purple-400 hover:underline max-w-[250px] truncate font-mono"
            >
               <ExternalLink size={12} />
               {bookmark.url}
            </a>
        </div>
      </td>
      <td className="px-6 py-4 align-top max-w-sm">
         <p className="text-slate-600 dark:text-slate-400 text-sm line-clamp-2 leading-relaxed">
            {bookmark.description}
         </p>
      </td>
      <td className="px-6 py-4 align-top">
        <div className="flex flex-wrap gap-1.5">
          {bookmark.tags.slice(0, 4).map((tag, idx) => (
            <span key={idx} className="inline-flex items-center px-2 py-1 rounded-md bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs text-slate-600 dark:text-slate-300 whitespace-nowrap">
              <Tag size={10} className="mr-1 opacity-50" />
              {tag}
            </span>
          ))}
          {bookmark.tags.length > 4 && (
            <span className="text-xs text-slate-400 py-1 px-1">+{bookmark.tags.length - 4}</span>
          )}
        </div>
      </td>
      <td className="px-6 py-4 align-top text-right whitespace-nowrap">
        <div className="flex items-center justify-end gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
            <button 
              onClick={() => onEdit(bookmark)}
              className="p-2 text-slate-400 hover:text-purple-600 hover:bg-purple-50 dark:hover:bg-purple-900/20 rounded-lg transition-all"
              title="Edit"
            >
               <Pencil size={16} />
            </button>
            <button 
              onClick={() => onDelete(bookmark.id)}
              className="p-2 text-slate-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-lg transition-all"
              title="Delete"
            >
               <Trash2 size={16} />
            </button>
        </div>
      </td>
    </tr>
  );
};