import { Moon, Sun } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useTheme } from "@/contexts/ThemeContext";

interface DarkModeToggleProps {
  variant?: "default" | "outline" | "ghost" | "destructive" | "secondary" | "link";
  size?: "default" | "sm" | "lg" | "icon";
  className?: string;
}

export function DarkModeToggle({ 
  variant = "ghost", 
  size = "icon",
  className = ""
}: DarkModeToggleProps) {
  const { isDarkMode, toggleDarkMode } = useTheme();

  return (
    <Button
      variant={variant}
      size={size}
      onClick={toggleDarkMode}
      className={`transition-all duration-300 ${className}`}
      aria-label={isDarkMode ? "Switch to light mode" : "Switch to dark mode"}
    >
      {isDarkMode ? (
        <Sun className="h-4 w-4 text-yellow-500 dark:text-yellow-400" />
      ) : (
        <Moon className="h-4 w-4 text-gray-700 dark:text-gray-200" />
      )}
    </Button>
  );
}

export function DarkModeToggleWithText({ 
  variant = "outline", 
  size = "default",
  className = ""
}: DarkModeToggleProps) {
  const { isDarkMode, toggleDarkMode } = useTheme();

  return (
    <Button
      variant={variant}
      size={size}
      onClick={toggleDarkMode}
      className={`transition-all duration-300 gap-2 ${className}`}
      aria-label={isDarkMode ? "Switch to light mode" : "Switch to dark mode"}
    >
      {isDarkMode ? (
        <>
          <Sun className="h-4 w-4 text-yellow-500 dark:text-yellow-400" />
          <span className="text-sm">Light Mode</span>
        </>
      ) : (
        <>
          <Moon className="h-4 w-4 text-gray-700 dark:text-gray-200" />
          <span className="text-sm">Dark Mode</span>
        </>
      )}
    </Button>
  );
}