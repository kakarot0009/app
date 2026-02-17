import { GoogleGenAI, Type } from "@google/genai";
import { GeneratedProject, ProjectConfig } from "../types";

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

const wait = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

async function retryWithBackoff<T>(fn: () => Promise<T>, retries = 5, delay = 1000): Promise<T> {
  try {
    return await fn();
  } catch (error: any) {
    const isRateLimit = error?.status === 429 || error?.code === 429 || error?.message?.includes('429') || error?.message?.includes('quota') || error?.message?.includes('rate limit');
    
    if (retries > 0 && isRateLimit) {
      console.warn(`Rate limit hit. Retrying in ${delay}ms... (${retries} attempts remaining)`);
      await wait(delay);
      return retryWithBackoff(fn, retries - 1, delay * 2);
    }
    throw error;
  }
}

export const enhanceUserPrompt = async (originalPrompt: string): Promise<string> => {
  if (!originalPrompt.trim()) return "";
  
  const modelId = "gemini-3-flash-preview";
  
  try {
     const response = await retryWithBackoff(() => ai.models.generateContent({
      model: modelId,
      contents: `You are an expert technical writer and C++ architect. Rewrite the following user prompt to be more technical, detailed, and optimized for an AI that generates C++ applications (specifically for AIDE/Android NDK or CMake environments). 
      
      Original Prompt: "${originalPrompt}"
      
      Requirements for rewritten prompt:
      1. Mention modern C++ standards (e.g., C++17/20).
      2. Briefly suggest appropriate standard libraries, patterns, or build flags (e.g. -Wall).
      3. Be concise but specific about structure.
      4. Output ONLY the rewritten prompt text, no explanations.`,
    }));
    return response.text?.trim() || originalPrompt;
  } catch (e) {
    console.error("Enhance failed", e);
    return originalPrompt;
  }
};

export const generateCppProject = async (prompt: string, config: ProjectConfig): Promise<GeneratedProject> => {
  const modelId = "gemini-3-pro-preview";

  const systemInstruction = `
    You are an expert C++ and Android NDK developer specializing in generating code for AIDE (Android IDE) and mobile C++ environments.
    
    Your task is to generate a complete, working C++ project based on the user's request and configuration.
    
    CONFIGURATION:
    - App Name: "${config.appName}"
    - Package Name: "${config.packageName}"
    - Target Environment: Android 10+ (API Level 29+ to 34)
    
    GUIDELINES:
    1. Structure:
       - If the user asks for a simple console app, generate a standard 'main.cpp' and 'CMakeLists.txt'.
       - If the user asks for an Android native app or game:
         - Generate an 'AndroidManifest.xml' at the root or appropriate location.
         - Ensure 'AndroidManifest.xml' uses the provided Package Name ("${config.packageName}") and App Name ("${config.appName}").
         - Ensure 'AndroidManifest.xml' sets 'android:minSdkVersion="29"' (or higher) and 'android:targetSdkVersion="34"'.
         - Ensure 'AndroidManifest.xml' refers to an icon as '@drawable/icon' (The icon file will be added automatically, assume it exists).
         - Include standard NDK build files like 'jni/Android.mk' and 'jni/Application.mk'.
    2. Completeness: Provide FULL implementation details. No placeholders.
    3. Compatibility: Ensure code is C++17 compliant.
    4. Build Files: ALWAYS include a build file ('CMakeLists.txt', 'Android.mk', or 'build.gradle') appropriate for the project type.
    
    Output strictly in JSON format matching the schema provided.
  `;

  try {
    const response = await retryWithBackoff(() => ai.models.generateContent({
      model: modelId,
      contents: prompt,
      config: {
        systemInstruction: systemInstruction,
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            projectName: { type: Type.STRING, description: "A valid directory name for the project" },
            description: { type: Type.STRING, description: "Short description of what the code does" },
            targetEnvironment: { 
              type: Type.STRING, 
              enum: ["console", "android-ndk", "generic"],
              description: "The intended runtime environment"
            },
            files: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  path: { type: Type.STRING, description: "Relative file path, e.g., src/main.cpp" },
                  content: { type: Type.STRING, description: "The full source code content" },
                  type: { 
                    type: Type.STRING, 
                    enum: ["source", "header", "build", "config", "asset", "other"] 
                  }
                },
                required: ["path", "content", "type"]
              }
            }
          },
          required: ["projectName", "description", "files", "targetEnvironment"]
        }
      }
    }), 5, 2000); // Retry up to 5 times, starting with 2s delay

    if (!response.text) {
      throw new Error("No response generated from Gemini.");
    }

    const projectData = JSON.parse(response.text) as GeneratedProject;
    return projectData;

  } catch (error: any) {
    console.error("Error generating project:", error);
    if (error?.status === 429 || error?.code === 429 || error?.message?.includes('429')) {
       throw new Error("Service is currently busy (Rate Limit Exceeded). Please try again in a moment.");
    }
    throw error;
  }
};