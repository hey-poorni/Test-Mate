'use server';
/**
 * @fileOverview Generates structured test cases from a user's project idea.
 *
 * - generateTestCasesFromProjectIdea - A function that generates test cases based on a project idea.
 * - GenerateTestCasesInput - The input type for the generateTestCasesFromProjectIdea function.
 * - GenerateTestCasesOutput - The return type for the generateTestCasesFromProjectIdea function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const GenerateTestCasesInputSchema = z.object({
  projectIdea: z.string().describe('The user-provided project idea.'),
  projectSummary: z.string().describe('The confirmed summary of the project idea.'),
});
export type GenerateTestCasesInput = z.infer<typeof GenerateTestCasesInputSchema>;

const TestCaseSchema = z.object({
  moduleName: z.string().describe('The module to be tested.'),
  testCaseDescription: z.string().describe('A description of the test case.'),
  expectedOutcome: z.string().describe('The expected outcome of the test case.'),
});

const GenerateTestCasesOutputSchema = z.array(TestCaseSchema);
export type GenerateTestCasesOutput = z.infer<typeof GenerateTestCasesOutputSchema>;

export async function generateTestCasesFromProjectIdea(
  input: GenerateTestCasesInput
): Promise<GenerateTestCasesOutput> {
  return generateTestCasesFlow(input);
}

const prompt = ai.definePrompt({
  name: 'generateTestCasesPrompt',
  input: {
    schema: GenerateTestCasesInputSchema,
  },
  output: {
    schema: GenerateTestCasesOutputSchema,
  },
  prompt: `You are an expert test case generator. Given a project idea and its summary, you will generate structured test cases.

Project Idea: {{{projectIdea}}}
Project Summary: {{{projectSummary}}}

Generate a set of test cases, each including:
- Module Name: The name of the module being tested.
- Test Case Description: A clear and concise description of the test case.
- Expected Outcome: The expected result of the test case.

Ensure the test cases are comprehensive and cover various aspects of the project.

Output should be a JSON array of test cases. Each test case must have the moduleName, testCaseDescription, and expectedOutcome fields populated.
`,
});

const generateTestCasesFlow = ai.defineFlow(
  {
    name: 'generateTestCasesFlow',
    inputSchema: GenerateTestCasesInputSchema,
    outputSchema: GenerateTestCasesOutputSchema,
  },
  async input => {
    const {output} = await prompt(input);
    return output!;
  }
);
