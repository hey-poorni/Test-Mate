import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

type TestCaseForId = {
  moduleName: string;
};

// Function to get initials from a string
const getInitials = (name: string): string => {
  if (!name) return "GEN";
  return name
    .split(' ')
    .map(word => word.charAt(0))
    .join('')
    .toUpperCase();
};

export function addTestCasesIds<T extends TestCaseForId>(testCases: T[]): (T & { testCaseId: string })[] {
  const moduleCounts: { [key: string]: number } = {};

  return testCases.map(testCase => {
    const initials = getInitials(testCase.moduleName);
    if (!moduleCounts[initials]) {
      moduleCounts[initials] = 0;
    }
    moduleCounts[initials]++;
    const testCaseId = `${initials}-${String(moduleCounts[initials]).padStart(3, '0')}`;
    return { ...testCase, testCaseId };
  });
}

export function exportToCsv(data: Record<string, any>[], filename: string) {
  if (typeof window === "undefined" || !data || data.length === 0) {
    return;
  }

  const headers = Object.keys(data[0]);
  
  const formatValue = (value: any): string => {
    if (value === null || value === undefined) {
      return '';
    }
    const stringValue = String(value);
    if (/[",\n\r]/.test(stringValue)) {
      return `"${stringValue.replace(/"/g, '""')}"`;
    }
    return stringValue;
  };

  const csvRows = [
    headers.map(formatValue).join(','),
    ...data.map(row => 
      headers.map(header => formatValue(row[header])).join(',')
    )
  ];

  const csvString = csvRows.join('\r\n');
  const blob = new Blob([csvString], { type: 'text/csv;charset=utf-8;' });
  
  const link = document.createElement("a");
  const url = URL.createObjectURL(blob);
  link.setAttribute("href", url);
  link.setAttribute("download", filename);
  link.style.visibility = 'hidden';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}
