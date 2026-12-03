import { Moon, Sun } from "lucide-react";
import { useTheme } from "@/hooks/useTheme";

/** Icon button that switches between dark and light; the icon shows the theme you'll switch to. */
export default function ThemeToggle({ className = "" }: { className?: string }) {
  const { theme, toggle } = useTheme();
  const next = theme === "dark" ? "light" : "dark";
  return (
    <button
      type="button"
      onClick={toggle}
      aria-label={`Switch to ${next} mode`}
      title={`Switch to ${next} mode`}
      className={`group relative inline-grid h-11 w-11 place-items-center text-foreground transition-colors hover:text-accent-text ${className}`}
    >
      <Sun className={`col-start-1 row-start-1 h-5 w-5 transition-all duration-300 ${theme === "dark" ? "rotate-0 scale-100 opacity-100" : "-rotate-90 scale-50 opacity-0"}`} aria-hidden="true" />
      <Moon className={`col-start-1 row-start-1 h-5 w-5 transition-all duration-300 ${theme === "light" ? "rotate-0 scale-100 opacity-100" : "rotate-90 scale-50 opacity-0"}`} aria-hidden="true" />
    </button>
  );
}
