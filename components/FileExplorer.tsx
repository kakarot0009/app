import React, { useState } from 'react';
import { GeneratedFile } from '../types';
import { FileIcon, Icons } from './Icon';

interface FileExplorerProps {
  projectName: string;
  description: string;
  files: GeneratedFile[];
  selectedFile: GeneratedFile | null;
  onSelectFile: (file: GeneratedFile) => void;
  targetEnvironment: string;
}

const FileExplorer: React.FC<FileExplorerProps> = ({ 
  projectName, 
  description,
  files, 
  selectedFile, 
  onSelectFile,
  targetEnvironment
}) => {
  const [showInfo, setShowInfo] = useState(true);

  return (
    <div className="flex flex-col h-full bg-ide-sidebar border-r border-ide-border">
      <div className="p-3 text-xs font-bold text-gray-500 uppercase tracking-wider flex items-center justify-between">
        <span>Explorer</span>
        <span className="bg-ide-active px-2 py-0.5 rounded text-gray-400 text-[10px]">{targetEnvironment}</span>
      </div>
      
      <div className="flex flex-col flex-1 overflow-y-auto">
        {/* Project Header */}
        <div className="flex items-center px-2 py-1 text-sm text-gray-300 cursor-default">
          <Icons.ChevronDown size={16} className="mr-1 text-gray-500" />
          <span className="font-bold text-blue-400 truncate">{projectName || 'Untitled'}</span>
        </div>

        {/* Project Info / Preview Pane */}
        {description && (
          <div className="mx-2 mb-3 mt-1 rounded bg-[#1e1e1e] border border-ide-border overflow-hidden">
             <button 
               onClick={() => setShowInfo(!showInfo)}
               className="w-full flex items-center justify-between px-2 py-1 bg-ide-active/50 hover:bg-ide-active text-[11px] text-gray-400 transition-colors"
             >
               <span className="flex items-center gap-1 font-semibold">
                 <Icons.Info size={10} />
                 Info
               </span>
               {showInfo ? <Icons.ChevronDown size={10} /> : <Icons.ChevronRight size={10} />}
             </button>
             {showInfo && (
               <div className="p-2 text-[11px] text-gray-500 leading-relaxed border-t border-ide-border/50">
                 {description}
               </div>
             )}
          </div>
        )}

        {/* Files List */}
        <div className="flex flex-col">
          {files.map((file) => {
            const isSelected = selectedFile?.path === file.path;
            return (
              <button
                key={file.path}
                onClick={() => onSelectFile(file)}
                className={`flex items-center w-full px-6 py-1 text-sm transition-colors text-left group ${
                  isSelected 
                    ? 'bg-ide-active text-white border-l-2 border-ide-accent' 
                    : 'text-gray-400 hover:bg-[#2a2d2e] hover:text-gray-200 border-l-2 border-transparent'
                }`}
              >
                <FileIcon filename={file.path} className="mr-2 w-4 h-4 shrink-0" />
                <span className="truncate font-mono text-[13px]">{file.path}</span>
              </button>
            );
          })}
        </div>
        
        {files.length === 0 && (
          <div className="px-4 py-8 text-center text-gray-500 text-sm italic">
            No files generated yet.
          </div>
        )}
      </div>
    </div>
  );
};

export default FileExplorer;