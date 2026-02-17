import React, { useState } from 'react';
import { Icons } from './Icon';

interface CodeEditorProps {
  filename: string;
  content: string;
  isBinary?: boolean;
}

const CodeEditor: React.FC<CodeEditorProps> = ({ filename, content, isBinary }) => {
  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    navigator.clipboard.writeText(content);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const isImage = filename.match(/\.(png|jpg|jpeg|gif|webp)$/i) || (isBinary && content.startsWith('data:image'));

  const lines = !isImage ? content.split('\n') : [];

  return (
    <div className="flex flex-col h-full bg-ide-bg text-ide-text">
      {/* Editor Header */}
      <div className="flex items-center justify-between px-4 py-2 bg-ide-sidebar border-b border-ide-border">
        <span className="text-sm font-medium text-gray-300 select-none">{filename}</span>
        {!isImage && (
          <button
            onClick={handleCopy}
            className="flex items-center gap-2 px-3 py-1 text-xs font-medium text-gray-400 hover:text-white transition-colors rounded hover:bg-white/5"
          >
            {copied ? <Icons.Check size={14} className="text-green-500" /> : <Icons.Copy size={14} />}
            {copied ? 'Copied' : 'Copy'}
          </button>
        )}
      </div>

      {/* Content Area */}
      <div className="flex-1 overflow-auto font-mono text-sm leading-6">
        {isImage ? (
          <div className="flex items-center justify-center h-full p-8 bg-[#1e1e1e]">
             <div className="flex flex-col items-center">
                <div className="border border-ide-border p-2 bg-[#2d2d2d] rounded-md shadow-lg">
                  <img src={content.startsWith('data:') ? content : `data:image/png;base64,${content}`} alt={filename} className="max-w-xs max-h-96 object-contain" />
                </div>
                <span className="mt-4 text-gray-500 text-xs">Image Preview</span>
             </div>
          </div>
        ) : (
          <div className="flex min-h-full">
            {/* Line Numbers */}
            <div className="flex-none w-12 py-4 text-right pr-3 bg-ide-bg text-gray-600 select-none border-r border-ide-border/30">
              {lines.map((_, i) => (
                <div key={i} className="leading-6">{i + 1}</div>
              ))}
            </div>
            
            {/* Source Code */}
            <div className="flex-1 p-4 whitespace-pre overflow-x-auto">
              {lines.map((line, i) => (
                <div key={i} className="leading-6">
                  {line === '' ? <br/> : line}
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default CodeEditor;