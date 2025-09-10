'use server';

import { summarizeProjectIdea } from '@/ai/flows/summarize-project-idea';
import { generateTestCasesFromProjectIdea, GenerateTestCasesOutput } from '@/ai/flows/generate-test-cases-from-project-idea';

export async function getProjectSummary(projectIdea: string): Promise<string> {
  if (!projectIdea || projectIdea.trim().length === 0) {
    throw new Error('Project idea cannot be empty.');
  }
  try {
    const result = await summarizeProjectIdea({ projectIdea });
    return result.summary;
  } catch (error) {
    console.error("Error in getProjectSummary:", error);
    throw new Error("Failed to get project summary from AI.");
  }
}

export async function generateTestCases(projectIdea: string, projectSummary: string): Promise<GenerateTestCasesOutput> {
  if (!projectIdea || !projectSummary) {
    throw new Error('Project idea and summary are required to generate test cases.');
  }
  try {
    const result = await generateTestCasesFromProjectIdea({ projectIdea, projectSummary });
    return result;
  } catch (error) {
    console.error("Error in generateTestCases:", error);
    throw new Error("Failed to generate test cases from AI.");
  }
}
