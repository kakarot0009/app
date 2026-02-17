import React, { useState } from 'react';
import JSZip from 'jszip';
import { generateCppProject, enhanceUserPrompt } from './services/geminiService';
import { GeneratedProject, GeneratedFile, GenerationStatus, ProjectConfig } from './types';
import CodeEditor from './components/CodeEditor';
import FileExplorer from './components/FileExplorer';
import { Icons } from './components/Icon';

const PREDEFINED_PROMPTS = [
  "Create a 'Hello World' console app with a Makefile",
  "Build a simple calculator class with headers",
  "Generate an Android NDK OpenGL ES triangle example",
  "Create a C++ file manager using standard filesystem lib"
];

function App() {
  const [prompt, setPrompt] = useState('');
  const [project, setProject] = useState<GeneratedProject | null>(null);
  const [selectedFile, setSelectedFile] = useState<GeneratedFile | null>(null);
  const [status, setStatus] = useState<GenerationStatus>({ isGenerating: false, step: 'idle' });
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [isEnhancing, setIsEnhancing] = useState(false);
  
  // Project Config State
  const [showSettings, setShowSettings] = useState(false);
  const [config, setConfig] = useState<ProjectConfig>({
    appName: 'My C++ App',
    packageName: 'com.example.cppapp',
    iconData: null
  });

  const handleEnhance = async () => {
    if (!prompt.trim() || isEnhancing) return;
    setIsEnhancing(true);
    try {
      const enhanced = await enhanceUserPrompt(prompt);
      setPrompt(enhanced);
    } catch (e) {
      console.error("Enhancement error", e);
    } finally {
      setIsEnhancing(false);
    }
  };

  const handleIconUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        const result = reader.result as string;
        setConfig(prev => ({ ...prev, iconData: result }));
      };
      reader.readAsDataURL(file);
    }
  };

  const handleGenerate = async () => {
    if (!prompt.trim()) return;
    
    setStatus({ isGenerating: true, step: 'Initializing AI...' });
    setProject(null);
    setSelectedFile(null);
    setShowSettings(false); // Close settings on generate

    try {
      setStatus({ isGenerating: true, step: 'Architecting Solution...' });
      const generatedProject = await generateCppProject(prompt, config);
      
      setStatus({ isGenerating: true, step: 'Finalizing Files...' });
      
      // Inject Icon if exists and not present
      if (config.iconData) {
        // Simple heuristic: if android, put in res/drawable, else assets
        const isAndroid = generatedProject.targetEnvironment === 'android-ndk';
        const iconPath = isAndroid ? 'res/drawable/icon.png' : 'assets/icon.png';
        
        // Remove existing icon if AI generated a placeholder
        generatedProject.files = generatedProject.files.filter(f => f.path !== iconPath);
        
        generatedProject.files.push({
          path: iconPath,
          content: config.iconData, // This is a data URI
          type: 'asset',
          isBinary: true
        });
      }

      setProject(generatedProject);
      
      if (generatedProject.files.length > 0) {
        const mainFile = generatedProject.files.find(f => f.path.includes('main.cpp')) || generatedProject.files[0];
        setSelectedFile(mainFile);
      }
    } catch (error) {
      console.error(error);
      setStatus({ isGenerating: false, step: 'idle', error: 'Failed to generate project. Please try again.' });
    } finally {
      setStatus({ isGenerating: false, step: 'idle' });
    }
  };

  const handleDownloadFile = () => {
    if (!project || !selectedFile) return;
    const element = document.createElement("a");
    
    let blob;
    if (selectedFile.isBinary) {
       // Convert data URI to blob
       const byteString = atob(selectedFile.content.split(',')[1]);
       const mimeString = selectedFile.content.split(',')[0].split(':')[1].split(';')[0];
       const ab = new ArrayBuffer(byteString.length);
       const ia = new Uint8Array(ab);
       for (let i = 0; i < byteString.length; i++) {
          ia[i] = byteString.charCodeAt(i);
       }
       blob = new Blob([ab], {type: mimeString});
    } else {
       blob = new Blob([selectedFile.content], {type: 'text/plain'});
    }

    element.href = URL.createObjectURL(blob);
    const filename = selectedFile.path.split('/').pop() || 'download.txt';
    element.download = filename;
    document.body.appendChild(element);
    element.click();
    document.body.removeChild(element);
  };

  const handleDownloadZip = async () => {
    if (!project) return;
    
    try {
      const zip = new JSZip();
      
      project.files.forEach(file => {
        if (file.isBinary) {
          // JSZip handles base64 string if configured, remove prefix
          const base64Data = file.content.split(',')[1]; // Remove 'data:image/png;base64,'
          zip.file(file.path, base64Data, {base64: true});
        } else {
          zip.file(file.path, file.content);
        }
      });
      
      zip.file("README.md", `# ${project.projectName}\n\n${project.description}\n\nGenerated by CPP AIDE Builder.\nApp Name: ${config.appName}\nPackage: ${config.packageName}`);

      const blob = await zip.generateAsync({type: "blob"});
      const element = document.createElement("a");
      element.href = URL.createObjectURL(blob);
      element.download = `${project.projectName.replace(/\s+/g, '_')}.zip`;
      document.body.appendChild(element);
      element.click();
      document.body.removeChild(element);
    } catch (e) {
      console.error("Zip error", e);
      setStatus(prev => ({...prev, error: "Failed to create zip archive."}));
    }
  };

  return (
    <div className="flex h-screen w-screen bg-ide-bg text-ide-text overflow-hidden relative">
      
      {/* Sidebar - Collapsible */}
      <div className={`${sidebarOpen ? 'w-64' : 'w-0'} transition-all duration-300 ease-in-out flex-shrink-0 flex flex-col border-r border-ide-border overflow-hidden`}>
        <div className="h-14 flex items-center px-4 bg-ide-sidebar border-b border-ide-border">
          <span className="font-bold text-lg text-white tracking-tight flex items-center gap-2">
            <Icons.Cpu className="text-ide-accent" />
            AIDE Builder
          </span>
        </div>
        
        {project ? (
           <FileExplorer 
             projectName={project.projectName}
             description={project.description}
             files={project.files}
             selectedFile={selectedFile}
             onSelectFile={setSelectedFile}
             targetEnvironment={project.targetEnvironment}
           />
        ) : (
          <div className="flex-1 flex flex-col p-4 gap-4 overflow-y-auto">
             <div className="bg-[#2a2d2e] rounded p-3 border border-ide-border/50">
               <h3 className="text-xs font-semibold text-gray-400 uppercase mb-2">Project Config</h3>
               <div className="text-sm text-gray-300 space-y-1">
                 <div className="flex justify-between">
                   <span className="text-gray-500">App Name:</span>
                   <span className="truncate max-w-[120px]">{config.appName}</span>
                 </div>
                 <div className="flex justify-between">
                   <span className="text-gray-500">Package:</span>
                   <span className="truncate max-w-[120px]">{config.packageName}</span>
                 </div>
                 <div className="flex justify-between items-center">
                   <span className="text-gray-500">Icon:</span>
                   {config.iconData ? <Icons.Check size={12} className="text-green-500"/> : <span className="text-gray-600">-</span>}
                 </div>
                 <button 
                   onClick={() => setShowSettings(true)}
                   className="w-full mt-2 py-1 text-xs bg-ide-accent/10 hover:bg-ide-accent/20 text-ide-accent rounded border border-ide-accent/30 transition"
                 >
                   Edit Configuration
                 </button>
               </div>
             </div>

             <div className="border-t border-ide-border my-2"></div>
             <p className="text-xs font-semibold text-gray-500 uppercase">Examples</p>
             <div className="flex flex-col gap-2">
                {PREDEFINED_PROMPTS.map((p, i) => (
                  <button 
                    key={i} 
                    onClick={() => setPrompt(p)}
                    className="text-left text-xs text-ide-accent hover:underline p-1 rounded hover:bg-white/5 transition"
                  >
                    {p}
                  </button>
                ))}
             </div>
          </div>
        )}
      </div>

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        
        {/* Top Navigation Bar */}
        <div className="h-14 bg-ide-bg border-b border-ide-border flex items-center justify-between px-4 gap-4">
           <div className="flex items-center gap-3 flex-1">
             <button onClick={() => setSidebarOpen(!sidebarOpen)} className="text-gray-400 hover:text-white">
               {sidebarOpen ? <Icons.Menu size={20} /> : <Icons.ChevronRight size={20} />}
             </button>
             
             {/* Input Area */}
             <div className="relative flex-1 max-w-2xl group">
                <input 
                  type="text" 
                  value={prompt}
                  onChange={(e) => setPrompt(e.target.value)}
                  placeholder="Describe your C++ app (e.g., 'A simple HTTP server')..."
                  className="w-full bg-[#3c3c3c] text-white text-sm rounded-md pl-4 pr-16 py-2 focus:outline-none focus:ring-1 focus:ring-ide-accent placeholder-gray-500 border border-transparent focus:border-ide-accent transition-all"
                  onKeyDown={(e) => e.key === 'Enter' && handleGenerate()}
                />
                <div className="absolute right-2 top-1/2 -translate-y-1/2 flex items-center gap-1">
                   <button 
                    onClick={() => setShowSettings(true)}
                    className="p-1 rounded text-gray-400 hover:text-white hover:bg-white/10 transition-colors"
                    title="Project Settings"
                   >
                    <Icons.Settings size={14} />
                   </button>
                   <button 
                    onClick={handleEnhance}
                    disabled={isEnhancing || !prompt}
                    className={`p-1 rounded transition-colors ${
                      isEnhancing ? 'text-ide-accent animate-spin' : 'text-gray-400 hover:text-ide-accent hover:bg-white/10'
                    }`}
                    title="Auto-enhance prompt"
                   >
                    <Icons.Wand2 size={14} />
                   </button>
                </div>
             </div>
             
             <button 
                onClick={handleGenerate}
                disabled={status.isGenerating || !prompt}
                className={`flex items-center gap-2 px-4 py-2 rounded-md text-sm font-medium transition-all shadow-lg
                  ${status.isGenerating || !prompt 
                    ? 'bg-gray-700 text-gray-500 cursor-not-allowed shadow-none' 
                    : 'bg-ide-accent hover:bg-blue-600 text-white shadow-blue-900/20'}`}
             >
                {status.isGenerating ? (
                  <>
                     <div className="animate-spin rounded-full h-4 w-4 border-2 border-white/20 border-t-white"></div>
                     <span>Building...</span>
                  </>
                ) : (
                  <>
                    <Icons.Play size={16} />
                    <span>Generate</span>
                  </>
                )}
             </button>
           </div>
           
           <div className="flex items-center gap-2">
              {project && (
                <>
                  <button 
                    onClick={handleDownloadFile}
                    className="flex items-center gap-2 px-3 py-1.5 text-xs bg-[#3c3c3c] hover:bg-[#4c4c4c] text-gray-200 rounded border border-gray-600 transition"
                    title="Download current file"
                  >
                    <Icons.FileText size={14} />
                    <span className="hidden xl:inline">File</span>
                  </button>
                  <button 
                    onClick={handleDownloadZip}
                    className="flex items-center gap-2 px-3 py-1.5 text-xs bg-ide-comment/20 hover:bg-ide-comment/30 text-green-100 rounded border border-ide-comment/50 transition"
                    title="Download project as ZIP"
                  >
                    <Icons.Archive size={14} />
                    <span className="hidden sm:inline">Download Zip</span>
                  </button>
                </>
              )}
           </div>
        </div>

        {/* Editor Area */}
        <div className="flex-1 bg-[#1e1e1e] relative overflow-hidden">
          {status.isGenerating ? (
            <div className="absolute inset-0 flex flex-col items-center justify-center z-10 bg-[#1e1e1e]/80 backdrop-blur-sm">
              <div className="text-ide-accent mb-4">
                <Icons.Cpu size={48} className="animate-pulse" />
              </div>
              <h2 className="text-xl font-mono text-gray-200 mb-2">Generating Project</h2>
              <p className="text-gray-500 text-sm animate-pulse">{status.step}</p>
            </div>
          ) : null}

          {project && selectedFile ? (
            <CodeEditor 
              filename={selectedFile.path} 
              content={selectedFile.content} 
              isBinary={selectedFile.isBinary}
            />
          ) : (
            <div className="h-full flex flex-col items-center justify-center text-gray-600 select-none p-8 text-center">
               {!status.isGenerating && (
                 <>
                  <div className="w-16 h-16 bg-[#2d2d2d] rounded-xl flex items-center justify-center mb-4 text-gray-500">
                    <Icons.Terminal size={32} />
                  </div>
                  <h3 className="text-lg font-medium text-gray-400 mb-2">Welcome to CPP AIDE Builder</h3>
                  <p className="max-w-md text-sm text-gray-600 mb-6">
                    Configure your App Details in Settings, then enter a prompt to build.
                    <br/>Use the <Icons.Wand2 size={12} className="inline mx-1"/> wand to enhance your prompts.
                  </p>
                 </>
               )}
            </div>
          )}
        </div>
        
        {/* Status Bar */}
        <div className="h-6 bg-ide-accent flex items-center px-3 justify-between text-[11px] text-white select-none">
           <div className="flex items-center gap-4">
             <span className="flex items-center gap-1">
               <Icons.Check size={10} />
               Ready
             </span>
             {project && (
               <>
                <span>•</span>
                <span>{project.files.length} Files</span>
                <span>•</span>
                <span>{project.targetEnvironment.toUpperCase()}</span>
               </>
             )}
           </div>
           <div className="flex items-center gap-4 opacity-80">
             <span>{selectedFile ? (selectedFile.isBinary ? 'Binary' : 'Text') : 'No File'}</span>
             <span>UTF-8</span>
             <span>C++</span>
           </div>
        </div>

      </div>

      {/* Settings Modal */}
      {showSettings && (
        <div className="absolute inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm">
           <div className="bg-[#252526] border border-ide-border w-full max-w-md rounded-lg shadow-2xl p-6">
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-lg font-bold text-white flex items-center gap-2">
                  <Icons.Settings className="text-ide-accent" size={20}/>
                  Project Configuration
                </h2>
                <button onClick={() => setShowSettings(false)} className="text-gray-400 hover:text-white">
                  <Icons.X size={20} />
                </button>
              </div>

              <div className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-gray-400 mb-1 uppercase">App Name</label>
                  <input 
                    type="text" 
                    value={config.appName}
                    onChange={(e) => setConfig(prev => ({...prev, appName: e.target.value}))}
                    className="w-full bg-[#1e1e1e] border border-ide-border rounded px-3 py-2 text-sm text-white focus:border-ide-accent focus:outline-none"
                    placeholder="e.g. My Awesome Game"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-400 mb-1 uppercase">Package Name</label>
                  <input 
                    type="text" 
                    value={config.packageName}
                    onChange={(e) => setConfig(prev => ({...prev, packageName: e.target.value}))}
                    className="w-full bg-[#1e1e1e] border border-ide-border rounded px-3 py-2 text-sm text-white focus:border-ide-accent focus:outline-none font-mono"
                    placeholder="e.g. com.studio.game"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-400 mb-1 uppercase">Target SDK</label>
                  <div className="w-full bg-[#1e1e1e] border border-ide-border rounded px-3 py-2 text-sm text-gray-400 cursor-not-allowed">
                    Android 10+ (API 29+)
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-400 mb-1 uppercase">App Icon</label>
                  <div className="flex items-start gap-4">
                     <div className="w-16 h-16 bg-[#1e1e1e] border border-ide-border rounded flex items-center justify-center overflow-hidden shrink-0">
                        {config.iconData ? (
                          <img src={config.iconData} alt="Icon Preview" className="w-full h-full object-cover" />
                        ) : (
                          <Icons.Image className="text-gray-600" />
                        )}
                     </div>
                     <div className="flex-1">
                        <label className="flex items-center gap-2 px-4 py-2 bg-[#3c3c3c] hover:bg-[#4c4c4c] text-white text-sm rounded cursor-pointer transition w-fit">
                           <Icons.Upload size={14} />
                           <span>Upload Image</span>
                           <input type="file" accept="image/*" className="hidden" onChange={handleIconUpload} />
                        </label>
                        <p className="text-[10px] text-gray-500 mt-2">Recommended: 512x512 PNG. Will be saved as res/drawable/icon.png</p>
                     </div>
                  </div>
                </div>
              </div>

              <div className="mt-8 flex justify-end">
                <button 
                  onClick={() => setShowSettings(false)}
                  className="px-4 py-2 bg-ide-accent hover:bg-blue-600 text-white text-sm font-medium rounded shadow-lg shadow-blue-900/20"
                >
                  Save & Close
                </button>
              </div>
           </div>
        </div>
      )}

      {/* Error Toast */}
      {status.error && (
        <div className="absolute bottom-10 right-10 bg-red-500 text-white px-4 py-3 rounded shadow-xl flex items-center gap-3 animate-bounce z-50">
           <Icons.X size={20} />
           <span>{status.error}</span>
           <button onClick={() => setStatus(prev => ({ ...prev, error: undefined }))} className="ml-2 hover:text-red-200">
             <Icons.X size={14} />
           </button>
        </div>
      )}

    </div>
  );
}

export default App;