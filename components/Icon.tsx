import React from 'react';
import { 
  FileCode, 
  FileCog, 
  FileJson, 
  FileText, 
  Folder, 
  FolderOpen, 
  ChevronRight, 
  ChevronDown,
  Download,
  Play,
  Copy,
  Check,
  Menu,
  X,
  Cpu,
  Terminal,
  Smartphone,
  Wand2,
  Archive,
  Info,
  Settings,
  Image,
  Upload
} from 'lucide-react';

export const Icons = {
  FileCode,
  FileCog,
  FileJson,
  FileText,
  Folder,
  FolderOpen,
  ChevronRight,
  ChevronDown,
  Download,
  Play,
  Copy,
  Check,
  Menu,
  X,
  Cpu,
  Terminal,
  Smartphone,
  Wand2,
  Archive,
  Info,
  Settings,
  Image,
  Upload
};

interface FileIconProps {
  filename: string;
  className?: string;
}

export const FileIcon: React.FC<FileIconProps> = ({ filename, className = "w-4 h-4" }) => {
  if (filename.endsWith('.cpp') || filename.endsWith('.c') || filename.endsWith('.cc')) {
    return <Icons.FileCode className={`${className} text-blue-400`} />;
  }
  if (filename.endsWith('.h') || filename.endsWith('.hpp')) {
    return <Icons.FileCode className={`${className} text-purple-400`} />;
  }
  if (filename.endsWith('.txt') || filename === 'CMakeLists.txt') {
    return <Icons.FileCog className={`${className} text-yellow-400`} />;
  }
  if (filename.endsWith('.mk') || filename.endsWith('.gradle')) {
    return <Icons.FileCog className={`${className} text-orange-400`} />;
  }
  if (filename.endsWith('.json') || filename.endsWith('.xml')) {
    return <Icons.FileJson className={`${className} text-green-400`} />;
  }
  if (filename.endsWith('.png') || filename.endsWith('.jpg') || filename.endsWith('.jpeg')) {
    return <Icons.Image className={`${className} text-pink-400`} />;
  }
  return <Icons.FileText className={`${className} text-gray-400`} />;
};