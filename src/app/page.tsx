"use client";

import { useState } from "react";
import { useToast } from "@/hooks/use-toast";
import { getProjectSummary, generateTestCases as generateTestCasesAction } from "./actions";
import { addTestCasesIds, exportToXlsx } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Skeleton } from "@/components/ui/skeleton";
import { Bot, ArrowRight, FileText, Beaker, ClipboardCheck, Download, Undo2, AlertCircle, CheckCircle, Clock } from "lucide-react";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Badge } from "@/components/ui/badge";


type AppState = "idle" | "summarizing" | "confirming" | "generating" | "results" | "error";

type TestCase = {
  moduleName: string;
  testCaseDescription: string;
  expectedOutcome: string;
  priority: 'P0' | 'P1' | 'P2';
  status: 'Pending' | 'Pass' | 'Fail';
};

type TestCaseWithId = TestCase & {
  testCaseId: string;
};

export default function Home() {
  const [appState, setAppState] = useState<AppState>("idle");
  const [idea, setIdea] = useState("");
  const [summary, setSummary] = useState("");
  const [testCases, setTestCases] = useState<TestCaseWithId[]>([]);
  const [error, setError] = useState<string | null>(null);
  const { toast } = useToast();

  const handleIdeaSubmit = async () => {
    if (!idea.trim()) {
      toast({
        variant: "destructive",
        title: "Input Required",
        description: "Please enter your project idea before proceeding.",
      });
      return;
    }
    setAppState("summarizing");
    setError(null);
    try {
      const result = await getProjectSummary(idea);
      setSummary(result);
      setAppState("confirming");
    } catch (e) {
      const errorMessage = e instanceof Error ? e.message : "An unknown error occurred.";
      setError(errorMessage);
      setAppState("error");
      toast({
        variant: "destructive",
        title: "Error Summarizing Idea",
        description: errorMessage,
      });
    }
  };

  const handleConfirmation = async () => {
    setAppState("generating");
    setError(null);
    try {
      const result = await generateTestCasesAction(idea, summary);
      const testCasesWithIds = addTestCasesIds(result);
      setTestCases(testCasesWithIds);
      setAppState("results");
    } catch (e) {
      const errorMessage = e instanceof Error ? e.message : "An unknown error occurred.";
      setError(errorMessage);
      setAppState("error");
      toast({
        variant: "destructive",
        title: "Error Generating Test Cases",
        description: errorMessage,
      });
    }
  };

  const handleEdit = () => {
    setAppState("idle");
  };
  
  const handleStartOver = () => {
    setIdea("");
    setSummary("");
    setTestCases([]);
    setError(null);
    setAppState("idle");
  };
  
  const handleExport = () => {
    const dataToExport = testCases.map(tc => ({
        "Test Case ID": tc.testCaseId,
        "Module": tc.moduleName,
        "Description": tc.testCaseDescription,
        "Expected Outcome": tc.expectedOutcome,
        "Actual Outcome": "", // Placeholder as per requirement
        "Priority": tc.priority,
        "Status": tc.status,
    }));
    exportToXlsx(dataToExport, "TestCases.xlsx");
    toast({
        title: "Export Successful",
        description: "Your test cases have been exported to TestCases.xlsx.",
    });
  };

  const groupedCases = testCases.reduce((acc, tc) => {
    if (!acc[tc.moduleName]) {
      acc[tc.moduleName] = [];
    }
    acc[tc.moduleName].push(tc);
    return acc;
  }, {} as Record<string, TestCaseWithId[]>);


  const renderContent = () => {
    switch (appState) {
      case "idle":
        return (
          <Card className="w-full max-w-2xl">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-2xl font-headline">
                <FileText />
                Describe Your Project
              </CardTitle>
              <CardDescription>
                Enter your project idea in natural language. Our AI will analyze it and prepare a summary for your confirmation.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Textarea
                value={idea}
                onChange={(e) => setIdea(e.target.value)}
                placeholder="e.g., An e-commerce website with user authentication, product catalog, and a shopping cart..."
                rows={6}
                className="text-base"
              />
            </CardContent>
            <CardFooter>
              <Button onClick={handleIdeaSubmit} className="ml-auto">
                Generate Summary <ArrowRight />
              </Button>
            </CardFooter>
          </Card>
        );
      
      case "summarizing":
        return (
          <Card className="w-full max-w-2xl">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-2xl font-headline">
                <Bot />
                Analyzing Your Idea...
              </CardTitle>
              <CardDescription>
                Our AI is processing your project description. This may take a moment.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <Skeleton className="h-8 w-3/4" />
              <Skeleton className="h-4 w-full" />
              <Skeleton className="h-4 w-5/6" />
            </CardContent>
          </Card>
        );

      case "confirming":
        return (
          <Card className="w-full max-w-2xl">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-2xl font-headline">
                <ClipboardCheck />
                Confirm Project Summary
              </CardTitle>
              <CardDescription>
                Please review the summary below. Does this accurately reflect your project idea?
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Alert>
                <Bot className="h-4 w-4" />
                <AlertTitle>AI-Generated Summary</AlertTitle>
                <AlertDescription className="text-foreground">
                  {summary}
                </AlertDescription>
              </Alert>
            </CardContent>
            <CardFooter className="flex justify-end gap-2">
              <Button variant="outline" onClick={handleEdit}>Edit Idea</Button>
              <Button onClick={handleConfirmation}>
                Looks Good, Generate Cases <ArrowRight />
              </Button>
            </CardFooter>
          </Card>
        );

      case "generating":
        return (
          <div className="flex flex-col items-center gap-4 text-center">
            <div className="p-4 bg-primary/10 rounded-full">
                <Beaker className="w-12 h-12 text-primary animate-pulse" />
            </div>
            <h2 className="text-2xl font-semibold font-headline">Generating Test Cases</h2>
            <p className="text-muted-foreground max-w-md">
              Our AI is crafting detailed test cases for your project. Please wait a few moments.
            </p>
          </div>
        );

      case "results":
        return (
          <Card className="w-full max-w-4xl">
            <CardHeader>
              <div className="flex flex-col sm:flex-row justify-between items-start gap-4">
                  <div>
                    <CardTitle className="text-2xl font-headline">Generated Test Cases</CardTitle>
                    <CardDescription>Here are the test cases for your project. You can export them or start over.</CardDescription>
                  </div>
                  <div className="flex gap-2 flex-shrink-0">
                    <Button variant="outline" onClick={handleStartOver}><Undo2 /> Start Over</Button>
                    <Button onClick={handleExport} disabled={testCases.length === 0}><Download/> Export to Excel</Button>
                  </div>
              </div>
            </CardHeader>
            <CardContent>
                {testCases.length > 0 ? (
                <Accordion type="multiple" defaultValue={Object.keys(groupedCases)} className="w-full">
                    {Object.entries(groupedCases).map(([moduleName, cases]) => (
                    <AccordionItem value={moduleName} key={moduleName}>
                        <AccordionTrigger className="text-lg font-medium">{moduleName}</AccordionTrigger>
                        <AccordionContent>
                        <ul className="space-y-4 pl-4">
                            {cases.map((tc) => (
                            <li key={tc.testCaseId} className="space-y-1">
                                <p className="font-semibold flex items-center gap-2">
                                    <ClipboardCheck className="text-primary" />
                                    {tc.testCaseId} - {tc.testCaseDescription}
                                </p>
                                <p className="text-muted-foreground pl-6">
                                    <span className="font-medium text-foreground">Expected Outcome:</span> {tc.expectedOutcome}
                                </p>
                                <div className="pl-6 flex items-center gap-4 text-sm">
                                    <Badge variant={
                                        tc.priority === 'P0' ? 'destructive' : 
                                        tc.priority === 'P1' ? 'secondary' : 'default'
                                    }>Priority: {tc.priority}</Badge>
                                    <Badge variant="outline" className="flex items-center gap-1">
                                        {tc.status === 'Pending' && <Clock className="h-3 w-3" />}
                                        {tc.status === 'Pass' && <CheckCircle className="h-3 w-3 text-green-500" />}
                                        Status: {tc.status}
                                    </Badge>
                                </div>
                            </li>
                            ))}
                        </ul>
                        </AccordionContent>
                    </AccordionItem>
                    ))}
                </Accordion>
                ) : (
                    <div className="text-center text-muted-foreground py-12">
                        <p>No test cases were generated.</p>
                    </div>
                )}
            </CardContent>
          </Card>
        );
      
      case "error":
        return (
            <Card className="w-full max-w-2xl">
                 <CardHeader>
                    <CardTitle className="flex items-center gap-2 text-2xl font-headline text-destructive">
                        <AlertCircle />
                        An Error Occurred
                    </CardTitle>
                    <CardDescription>
                        We're sorry, but something went wrong.
                    </CardDescription>
                </CardHeader>
                <CardContent>
                    <Alert variant="destructive">
                        <AlertCircle className="h-4 w-4" />
                        <AlertTitle>Error Details</AlertTitle>
                        <AlertDescription>
                            {error || "An unknown error occurred. Please try again."}
                        </AlertDescription>
                    </Alert>
                </CardContent>
                <CardFooter>
                    <Button onClick={handleStartOver} className="ml-auto">
                        <Undo2 /> Start Over
                    </Button>
                </CardFooter>
            </Card>
        );
    }
  };

  return (
    <div className="min-h-screen flex flex-col items-center justify-center p-4 sm:p-6 lg:p-8 transition-all duration-300">
      <header className="absolute top-0 left-0 right-0 p-4 flex justify-center items-center">
        <h1 className="text-3xl font-bold tracking-tight font-headline flex items-center gap-2">
          <Beaker className="text-primary" />
          TestMate
        </h1>
      </header>
      <main className="flex flex-col items-center justify-center w-full flex-1 px-4 text-center">
        <div className="animate-in fade-in-50 duration-500 w-full flex justify-center">
            {renderContent()}
        </div>
      </main>
      <footer className="w-full text-center p-4 text-muted-foreground text-sm">
        <p>Powered by GenAI. Built for developers.</p>
      </footer>
    </div>
  );
}
