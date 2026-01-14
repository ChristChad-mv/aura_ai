import { Search, FileText, Mail, Calendar, File, Music } from "lucide-react";
import { SimpleLibraryFile } from "@/hooks/useLibrary";

/**
 * Interface for a mention option in the dropdown
 * Represents either a command (@search, @doc, etc.) or a file from the library
 */
export interface MentionOption {
  id: string;
  label: string;
  icon: JSX.Element;
  type: "command" | "file";
  value: string;
  folderName?: string;
}

/**
 * Default mention options displayed when user types @
 * Includes common commands like search, documents, gmail, and calendar
 */
export const defaultMentionOptions: MentionOption[] = [
  {
    id: "search",
    label: "Recherche web",
    icon: <Search className="w-4 h-4" />,
    type: "command",
    value: "@search",
  },
  {
    id: "doc",
    label: "Documents",
    icon: <FileText className="w-4 h-4" />,
    type: "command",
    value: "@doc",
  },
  {
    id: "gmail",
    label: "Gmail",
    icon: <Mail className="w-4 h-4" />,
    type: "command",
    value: "@gmail",
  },
  {
    id: "calendar",
    label: "Calendar",
    icon: <Calendar className="w-4 h-4" />,
    type: "command",
    value: "@calendar",
  },
  {
    id: "spotify",
    label: "Spotify",
    icon: <Music className="w-4 h-4" />,
    type: "command",
    value: "@spotify",
  },
];

/**
 * Extract folder name from a GCS path
 * @param gcsPath - The full GCS path (e.g., gs://bucket/users/USER_ID/folders/cours_4a/file.pdf)
 * @returns The folder name extracted from the path, or undefined if not found
 * 
 * @example
 * extractFolderName("gs://bucket/users/123/folders/cours_4a/file.pdf")
 * // returns "cours_4a"
 */
function extractFolderName(gcsPath: string): string | undefined {
  const match = gcsPath.match(/\/folders\/([^/]+)\//);
  return match ? match[1] : undefined;
}

/**
 * Create mention options from a list of files
 * Filters files based on search query and converts them to MentionOption format
 * 
 * @param files - Array of files from the user's library
 * @param searchQuery - Optional search string to filter files by name
 * @returns Array of mention options ready to display in dropdown
 * 
 * @example
 * const files = [{ original_name: "report.pdf", gcs_path: "gs://..." }]
 * const options = createFileOptions(files, "rep")
 * // Returns filtered options matching "rep"
 */
export function createFileOptions(files: SimpleLibraryFile[], searchQuery: string = ""): MentionOption[] {
  const filtered = searchQuery
    ? files.filter((file) =>
        file.original_name.toLowerCase().includes(searchQuery.toLowerCase())
      )
    : files;

  return filtered.map((file) => ({
    id: file.gcs_path,
    label: file.original_name,
    icon: getFileIcon(file.original_name),
    type: "file" as const,
    value: file.gcs_path,
    folderName: extractFolderName(file.gcs_path),
  }));
}

/**
 * Get appropriate icon for a file based on its extension
 * @param fileName - The name of the file including extension
 * @returns JSX element representing the file type icon
 * 
 * @example
 * getFileIcon("document.pdf") // Returns <FileText /> icon
 * getFileIcon("image.png")    // Returns <File /> icon
 */
function getFileIcon(fileName: string): JSX.Element {
  const iconClass = "w-4 h-4";
  const extension = fileName.split('.').pop()?.toLowerCase();
  
  switch (extension) {
    case "pdf":
      return <FileText className={iconClass} />;
    case "doc":
    case "docx":
      return <FileText className={iconClass} />;
    case "jpg":
    case "jpeg":
    case "png":
    case "gif":
    case "webp":
      return <File className={iconClass} />;
    default:
      return <File className={iconClass} />;
  }
}
