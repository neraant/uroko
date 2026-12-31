import { createContext } from "react";
import type { ViewableFileType } from "@/shared/file/viewer/file-link";

export const OpenFileContext = createContext<((file: ViewableFileType) => void) | undefined>(undefined);
