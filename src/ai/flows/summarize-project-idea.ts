// Summarize Project Idea Flow
'use server';

/**
 * @fileOverview Summarizes a project idea and confirms it with the user.
 *
 * - summarizeProjectIdea - A function that summarizes the project idea.
 * - SummarizeProjectIdeaInput - The input type for the summarizeProjectIdea function.
 * - SummarizeProjectIdeaOutput - The return type for the summarizeProjectIdea function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const SummarizeProjectIdeaInputSchema = z.object({
  projectIdea: z
    .string()
    .describe('The project idea described in natural language.'),
});
export type SummarizeProjectIdeaInput = z.infer<typeof SummarizeProjectIdeaInputSchema>;

const SummarizeProjectIdeaOutputSchema = z.object({
  summary: z
    .string()
    .describe('A concise summary of the project idea for user confirmation.'),
});
export type SummarizeProjectIdeaOutput = z.infer<typeof SummarizeProjectIdeaOutputSchema>;

export async function summarizeProjectIdea(input: SummarizeProjectIdeaInput): Promise<SummarizeProjectIdeaOutput> {
  return summarizeProjectIdeaFlow(input);
}

const summarizeProjectIdeaPrompt = ai.definePrompt({
  name: 'summarizeProjectIdeaPrompt',
  input: {schema: SummarizeProjectIdeaInputSchema},
  output: {schema: SummarizeProjectIdeaOutputSchema},
  prompt: `You are an expert project manager. Please summarize the following project idea in simple language for user confirmation:\n\nProject Idea: {{{projectIdea}}}`,
});

const summarizeProjectIdeaFlow = ai.defineFlow(
  {
    name: 'summarizeProjectIdeaFlow',
    inputSchema: SummarizeProjectIdeaInputSchema,
    outputSchema: SummarizeProjectIdeaOutputSchema,
  },
  async input => {
    const {output} = await summarizeProjectIdeaPrompt(input);
    return output!;
  }
);
