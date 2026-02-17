export interface GeneratedFile {
  path: string;
  content: string;
  type: 'source' | 'header' | 'build' | 'config' | 'asset' | 'other';
  isBinary?: boolean;
}

export interface ProjectConfig {
  appName: string;
  packageName: string;
  iconData: string | null; // Base64 string
}

export interface GeneratedProject {
  projectName: string;
  description: string;
  targetEnvironment: 'console' | 'android-ndk' | 'generic';
  files: GeneratedFile[];
}

export interface GenerationStatus {
  isGenerating: boolean;
  step: string;
  error?: string;
}
