import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"
import * as XLSX from 'xlsx';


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


export function exportToXlsx(data: Record<string, any>[], filename: string, options: { projectName?: string } = {}) {
    if (typeof window === 'undefined' || !data || data.length === 0) {
        return;
    }

    const wb = XLSX.utils.book_new();

    // --- Create Metadata Worksheet ---
    const metadata = [
      ["Project Name:", options.projectName || "N/A"],
      ["Generated Date:", new Date().toUTCString()],
    ];
    const metaWs = XLSX.utils.aoa_to_sheet(metadata);
    metaWs['!cols'] = [{wch: 20}, {wch: 40}];
    XLSX.utils.book_append_sheet(wb, metaWs, "Metadata");
    

    // --- Create Test Cases Worksheet ---
    const ws = XLSX.utils.json_to_sheet(data);

    // --- Styling ---
    const headerStyle = {
        font: { bold: true, color: { rgb: "000000" }, sz: 12, name: "Calibri" },
        fill: { fgColor: { rgb: "E0E0E0" } }, // Light Gray
        alignment: { horizontal: "center", vertical: "center" }
    };

    const centeredColumns = ["Test Case ID", "Priority", "Status"];

    // Apply styles to header
    const range = XLSX.utils.decode_range(ws['!ref']!);
    for (let C = range.s.c; C <= range.e.c; ++C) {
        const addr = XLSX.utils.encode_cell({ r: 0, c: C });
        if (!ws[addr]) continue;
        ws[addr].s = headerStyle;
    }
    
    // Apply styles to data rows
    for (let R = range.s.r + 1; R <= range.e.r; ++R) {
        const isOdd = R % 2 !== 0; // Use odd for shading to keep first data row white
        for (let C = range.s.c; C <= range.e.c; ++C) {
            const cell_address = { c: C, r: R };
            const cell_ref = XLSX.utils.encode_cell(cell_address);
            if (!ws[cell_ref]) continue;

            const baseStyle = {
                font: { name: "Calibri", sz: 11 },
                alignment: { vertical: "center", wrapText: true }
            };

            ws[cell_ref].s = baseStyle;

            // Alternating row colors
            if (isOdd) {
                ws[cell_ref].s = { 
                    ...ws[cell_ref].s,
                    fill: { fgColor: { rgb: "F5F5F5" } } // Very light gray
                };
            }

            // Center specific columns
            const headerCell = XLSX.utils.encode_cell({ r: 0, c: C });
            const headerValue = ws[headerCell]?.v;
            
            if (centeredColumns.includes(headerValue)) {
                 ws[cell_ref].s.alignment = {
                    ...ws[cell_ref].s.alignment,
                    horizontal: "center"
                };
            }
        }
    }


    // --- Column Widths ---
    const colWidths = Object.keys(data[0]).map(key => {
        const maxLength = Math.max(
            ...data.map(row => String(row[key] || '').length),
            key.length
        );
        let width = Math.max(maxLength, 10) + 2; // Add padding
        if (key === 'Description' || key === 'Expected Outcome') {
            width = Math.min(width, 60);
        } else {
            width = Math.min(width, 30);
        }
        return { wch: width };
    });
    ws['!cols'] = colWidths;


    // --- Freeze Header Row ---
    ws['!autofilter'] = { ref: XLSX.utils.encode_range(range) };
    ws['!freeze'] = { y: 1, x: 1 };

    // --- Append Test Cases sheet to workbook ---
    XLSX.utils.book_append_sheet(wb, ws, "Test Cases");

    // --- Download ---
    XLSX.writeFile(wb, filename, { bookSST: true });
}
