"use client";

import { useState, useMemo } from "react";
import {
  Table,
  TableHeader,
  TableBody,
  TableRow,
  TableHead,
  TableCell,
} from "@/components/ui/table";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuCheckboxItem,
} from "@/components/ui/dropdown-menu";
import {
  Search,
  Filter,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  ChevronDown,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";

type Status = "Completed" | "Failed" | "In Progress";

type Task = {
  id: string;
  taskName: string;
  assignee: string;
  dueDate: string;
  status: Status;
  progress: number;
};

const initialTasks: Task[] = [
  { id: "TASK-001", taskName: "Design Landing Page", assignee: "Alice", dueDate: "2024-08-15", status: "Completed", progress: 100 },
  { id: "TASK-002", taskName: "Develop API Endpoints", assignee: "Bob", dueDate: "2024-08-20", status: "In Progress", progress: 60 },
  { id: "TASK-003", taskName: "Setup Database Schema", assignee: "Charlie", dueDate: "2024-08-10", status: "Failed", progress: 90 },
  { id: "TASK-004", taskName: "Implement User Authentication", assignee: "David", dueDate: "2024-08-22", status: "In Progress", progress: 30 },
  { id: "TASK-005", taskName: "Write Unit Tests", assignee: "Eve", dueDate: "2024-08-25", status: "Completed", progress: 100 },
  { id: "TASK-006", taskName: "Deploy to Staging", assignee: "Frank", dueDate: "2024-08-18", status: "In Progress", progress: 75 },
  { id: "TASK-007", taskName: "Fix Login Bug", assignee: "Grace", dueDate: "2024-08-12", status: "Failed", progress: 100 },
  { id: "TASK-008", taskName: "Update Documentation", assignee: "Heidi", dueDate: "2024-08-30", status: "In Progress", progress: 10 },
  { id: "TASK-009", taskName: "Create Marketing Assets", assignee: "Ivan", dueDate: "2024-09-01", status: "Completed", progress: 100 },
  { id: "TASK-010", taskName: "QA Testing", assignee: "Judy", dueDate: "2024-08-28", status: "In Progress", progress: 50 },
];

const statusConfig = {
  Completed: { icon: CheckCircle2, className: "bg-status-green/20 text-status-green-foreground" },
  Failed: { icon: XCircle, className: "bg-status-red/20 text-status-red-foreground" },
  "In Progress": { icon: AlertTriangle, className: "bg-status-yellow/20 text-status-yellow-foreground" },
};

export default function SpreadsheetPage() {
  const [tasks, setTasks] = useState<Task[]>(initialTasks);
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedRows, setSelectedRows] = useState<Set<string>>(new Set());
  const [statusFilter, setStatusFilter] = useState<Set<Status>>(new Set());

  const filteredTasks = useMemo(() => {
    return tasks.filter((task) => {
      const matchesSearch =
        task.id.toLowerCase().includes(searchTerm.toLowerCase()) ||
        task.taskName.toLowerCase().includes(searchTerm.toLowerCase()) ||
        task.assignee.toLowerCase().includes(searchTerm.toLowerCase());
      
      const matchesFilter = statusFilter.size === 0 || statusFilter.has(task.status);

      return matchesSearch && matchesFilter;
    });
  }, [tasks, searchTerm, statusFilter]);

  const handleSelectRow = (id: string) => {
    const newSelection = new Set(selectedRows);
    if (newSelection.has(id)) {
      newSelection.delete(id);
    } else {
      newSelection.add(id);
    }
    setSelectedRows(newSelection);
  };

  const handleSelectAll = () => {
    if (selectedRows.size === filteredTasks.length) {
      setSelectedRows(new Set());
    } else {
      setSelectedRows(new Set(filteredTasks.map((task) => task.id)));
    }
  };

  const toggleStatusFilter = (status: Status) => {
    const newFilter = new Set(statusFilter);
    if (newFilter.has(status)) {
        newFilter.delete(status);
    } else {
        newFilter.add(status);
    }
    setStatusFilter(newFilter);
  }

  const isAllSelected = selectedRows.size === filteredTasks.length && filteredTasks.length > 0;
  
  const totalTasks = filteredTasks.length;
  const averageProgress = totalTasks > 0 
    ? Math.round(filteredTasks.reduce((acc, task) => acc + task.progress, 0) / totalTasks)
    : 0;

  return (
    <div className="container mx-auto py-8">
      <h1 className="text-3xl font-bold mb-6">Modern Spreadsheet UI</h1>
      <div className="flex items-center mb-4 gap-4">
        <div className="relative flex-grow">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
          <Input
            placeholder="Search tasks..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pl-10"
          />
        </div>
      </div>
      <div className="border rounded-lg overflow-hidden">
        <div className="relative overflow-x-auto h-[60vh]">
          <Table className="min-w-full">
            <TableHeader className="sticky top-0 z-10 bg-card/80 backdrop-blur">
              <TableRow>
                <TableHead className="sticky left-0 bg-card/80 backdrop-blur w-12">
                  <Checkbox
                    checked={isAllSelected}
                    onCheckedChange={handleSelectAll}
                  />
                </TableHead>
                <TableHead className="sticky left-12 bg-card/80 backdrop-blur w-32 font-bold">Task ID</TableHead>
                <TableHead className="font-bold">Task Name</TableHead>
                <TableHead className="font-bold">Assignee</TableHead>
                <TableHead className="font-bold w-40">Due Date</TableHead>
                <TableHead className="font-bold w-48">
                    <div className="flex items-center gap-2">
                        Status
                        <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                                <Button variant="ghost" size="icon" className="h-6 w-6">
                                    <Filter className="h-4 w-4" />
                                </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent>
                                {(["Completed", "In Progress", "Failed"] as Status[]).map(status => (
                                    <DropdownMenuCheckboxItem
                                        key={status}
                                        checked={statusFilter.has(status)}
                                        onCheckedChange={() => toggleStatusFilter(status)}
                                    >
                                        {status}
                                    </DropdownMenuCheckboxItem>
                                ))}
                            </DropdownMenuContent>
                        </DropdownMenu>
                    </div>
                </TableHead>
                <TableHead className="font-bold w-48 text-right">Progress</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredTasks.map((task, index) => {
                const isSelected = selectedRows.has(task.id);
                const StatusIcon = statusConfig[task.status].icon;
                return (
                  <TableRow
                    key={task.id}
                    data-state={isSelected ? "selected" : undefined}
                    className={cn(
                        "transition-colors",
                        index % 2 === 0 ? "bg-background" : "bg-muted/50",
                        "hover:bg-primary/10",
                        {"bg-blue-100 dark:bg-blue-900/30": isSelected}
                    )}
                    onClick={() => handleSelectRow(task.id)}
                  >
                    <TableCell className="sticky left-0 bg-inherit w-12">
                      <Checkbox checked={isSelected} />
                    </TableCell>
                    <TableCell className="sticky left-12 bg-inherit w-32 font-medium">{task.id}</TableCell>
                    <TableCell>{task.taskName}</TableCell>
                    <TableCell>{task.assignee}</TableCell>
                    <TableCell>{task.dueDate}</TableCell>
                    <TableCell>
                      <Badge className={cn("gap-1.5", statusConfig[task.status].className)}>
                        <StatusIcon className="h-3.5 w-3.5" />
                        {task.status}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right">
                        <div className="flex items-center justify-end gap-2">
                            <span>{task.progress}%</span>
                            <div className="w-20 h-2 bg-muted rounded-full">
                                <div className={cn(
                                    "h-full rounded-full",
                                    task.status === "Completed" && "bg-status-green",
                                    task.status === "In Progress" && "bg-status-yellow",
                                    task.status === "Failed" && "bg-status-red"
                                )} style={{width: `${task.progress}%`}}/>
                            </div>
                        </div>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </div>
        <div className="sticky bottom-0 bg-card border-t p-4 flex justify-between items-center text-sm font-medium">
            <div>
                <span className="text-muted-foreground">Total Tasks: </span>
                <span>{totalTasks}</span>
            </div>
            <div>
                <span className="text-muted-foreground">Average Progress: </span>
                <span>{averageProgress}%</span>
            </div>
        </div>
      </div>
    </div>
  );
}
