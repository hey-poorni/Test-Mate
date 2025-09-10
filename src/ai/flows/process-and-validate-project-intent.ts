'use server';

/**
 * @fileOverview This file defines a Genkit flow for processing and validating project intents
 * expressed in natural language. It takes a project idea as input, uses NLU to understand
 * and validate the intent, and returns a summarized and confirmed project description.
 *
 * @exports {
 *   processAndValidateProjectIntent: (input: string) => Promise<string>;
 *   ProcessAndValidateProjectIntentInput: string;
 *   ProcessAndValidateProjectIntentOutput: string;
 * }
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const ProcessAndValidateProjectIntentInputSchema = z.string().describe('A natural language description of a project idea.');
export type ProcessAndValidateProjectIntentInput = z.infer<typeof ProcessAndValidateProjectIntentInputSchema>;

const ProcessAndValidateProjectIntentOutputSchema = z.string().describe('A summarized and validated description of the project idea.');
export type ProcessAndValidateProjectIntentOutput = z.infer<typeof ProcessAndValidateProjectIntentOutputSchema>;

export async function processAndValidateProjectIntent(input: string): Promise<string> {
  return processAndValidateProjectIntentFlow(input);
}

const processAndValidateProjectIntentPrompt = ai.definePrompt({
  name: 'processAndValidateProjectIntentPrompt',
  input: {schema: ProcessAndValidateProjectIntentInputSchema},
  output: {schema: ProcessAndValidateProjectIntentOutputSchema},
  prompt: `You are an AI assistant that specializes in understanding and validating project ideas.

  The user will provide a description of a project idea in natural language.
  Your task is to:
  1. Understand the core intent of the project idea.
  2. Summarize the project idea in a clear and concise manner.
  3. Confirm the summary with the user, ensuring it accurately reflects their intent.

  User Input: {{{$input}}}

  Summary and Confirmation: Please provide a summary of the project idea and phrase it as a confirmation question to ensure you understood correctly. For example: "You want to build a system that does X, Y, and Z. Is that correct?"
  `,
});

const processAndValidateProjectIntentFlow = ai.defineFlow(
  {
    name: 'processAndValidateProjectIntentFlow',
    inputSchema: ProcessAndValidateProjectIntentInputSchema,
    outputSchema: ProcessAndValidateProjectIntentOutputSchema,
  },
  async input => {
    const {output} = await processAndValidateProjectIntentPrompt(input);
    return output!;
  }
);
