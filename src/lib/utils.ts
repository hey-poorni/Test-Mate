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
    
    // --- Create Test Cases Worksheet ---
    const ws = XLSX.utils.json_to_sheet(data, {
        cellStyles: true,
    });

    // --- Styling Definitions ---
    const headerStyle = {
        font: { bold: true, color: { rgb: "FFFFFFFF" }, sz: 12, name: "Calibri" },
        fill: { fgColor: { rgb: "FF002060" } }, // Dark Blue
        alignment: { horizontal: "center", vertical: "center" }
    };
    
    const baseCellStyle = {
        font: { name: "Calibri", sz: 11 },
        alignment: { vertical: "center", wrapText: true }
    };

    const alternatingRowStyle = { 
        fill: { fgColor: { rgb: "FFF0F0F0" } } // Very light gray
    };

    const centeredColumns = ["Test Case ID", "Priority", "Status"];

    const getStatusStyle = (status: string) => {
        const style = { font: { bold: true, sz: 11, name: "Calibri", color: {rgb: "000000"} }, fill: {fgColor: {rgb: "FFFFC7CE"}}}; // Default Fail (Red)
        if (status === 'Pass') {
            style.fill.fgColor.rgb = "FFC6EFCE"; // Green
            style.font.color.rgb = "006100";
        } else if (status === 'Pending') {
            style.fill.fgColor.rgb = "FFFFEB9C"; // Yellow
            style.font.color.rgb = "9C6500";
        } else if (status === 'Fail') {
            style.fill.fgColor.rgb = "FFFFC7CE"; // Red
            style.font.color.rgb = "9C0006";
        }
        return style;
    };
     const getPriorityStyle = (priority: string) => {
        const style = { font: { bold: true, sz: 11, name: "Calibri", color: {rgb: "000000"} }};
        if (priority === 'P0') { // High
            style.font.color.rgb = "FFFF0000"; // Red
        } else if (priority === 'P1') { // Medium
            style.font.color.rgb = "FFFFC000"; // Yellow/Amber
        } else if (priority === 'P2') { // Low
             style.font.color.rgb = "FF00B050"; // Green
        }
        return style;
    };

    const range = XLSX.utils.decode_range(ws['!ref']!);
    
    // Apply styles to header
    for (let C = range.s.c; C <= range.e.c; ++C) {
        const addr = XLSX.utils.encode_cell({ r: 0, c: C });
        if (!ws[addr]) continue;
        ws[addr].s = headerStyle;
    }
    
    // Apply styles to data rows
    for (let R = range.s.r + 1; R <= range.e.r; ++R) {
        const isOdd = R % 2 !== 0; 
        for (let C = range.s.c; C <= range.e.c; ++C) {
            const cellAddress = { c: C, r: R };
            const cellRef = XLSX.utils.encode_cell(cellAddress);
            if (!ws[cellRef]) continue;

            ws[cellRef].s = {...baseCellStyle};

            if (isOdd) {
                ws[cellRef].s.fill = alternatingRowStyle.fill;
            }

            const headerCell = ws[XLSX.utils.encode_cell({ r: 0, c: C })];
            const headerValue = headerCell?.v;
            
            // Apply conditional formatting
            if (headerValue === 'Status') {
                const status = ws[cellRef].v as string;
                ws[cellRef].s = getStatusStyle(status);
            }
             if (headerValue === 'Priority') {
                const priority = ws[cellRef].v as string;
                ws[cellRef].s = { ...ws[cellRef].s, ...getPriorityStyle(priority) };
            }

            // Center specific columns
            if (centeredColumns.includes(headerValue)) {
                 ws[cellRef].s.alignment = {
                    ...ws[cellRef].s.alignment,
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
        let width = Math.max(maxLength, 10) + 2;
        if (key === 'Description' || key === 'Expected Outcome') {
            width = Math.min(width, 60);
        } else {
            width = Math.min(width, 30);
        }
        return { wch: width };
    });
    ws['!cols'] = colWidths;


    // --- Freeze Header Row & Add Filters ---
    ws['!autofilter'] = { ref: XLSX.utils.encode_range(range) };
    ws['!freeze'] = { y: 1, x: 1 };

    // --- Append sheets to workbook in order ---
    XLSX.utils.book_append_sheet(wb, metaWs, "Metadata");
    XLSX.utils.book_append_sheet(wb, ws, "Test Cases");

    // --- Download ---
    XLSX.writeFile(wb, filename, { bookSST: true });
}
