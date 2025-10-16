
import { GoogleGenAI } from "@google/genai";
import type { Class } from '../types';

// Fix: Per @google/genai guidelines, API key must be read directly from process.env and not checked for existence.
const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

const formatScheduleForPrompt = (classes: Class[]): string => {
  if (classes.length === 0) return "The student has no classes scheduled for today.";
  
  const sortedClasses = [...classes].sort((a, b) => a.startTime.localeCompare(b.startTime));
  
  let scheduleString = "Here is the student's schedule for today:\n";
  sortedClasses.forEach(c => {
    scheduleString += `- ${c.subjectName} from ${c.startTime} to ${c.endTime}.\n`;
  });
  return scheduleString;
};

export const getStudySuggestion = async (classes: Class[]): Promise<string> => {
  // Fix: Removed API key check to comply with @google/genai guidelines, which assume the key is always available.
  const schedulePrompt = formatScheduleForPrompt(classes);
  
  const prompt = `
    You are an academic advisor AI for a college student.
    Based on the following schedule, identify a significant free slot and suggest a productive study activity.
    Keep the suggestion concise, friendly, and under 50 words.
    
    ${schedulePrompt}
    
    Example suggestion: "Looks like you have a good break after your morning class! It could be a perfect time to review your notes for your next subject."
  `;
  
  try {
    const response = await ai.models.generateContent({
        model: "gemini-2.5-flash",
        contents: prompt
    });
    
    return response.text.trim();

  } catch (error) {
    console.error("Error calling Gemini API:", error);
    throw new Error("Failed to get suggestion from Gemini API.");
  }
};