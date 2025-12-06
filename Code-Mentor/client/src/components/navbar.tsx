import { Code2, Zap, Flame, Trophy, LogOut, History, Medal, Users } from "lucide-react";
import { Link } from "wouter";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ThemeToggle } from "@/components/theme-toggle";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { useAuth } from "@/hooks/useAuth";
import type { Language } from "@shared/schema";
import { cn } from "@/lib/utils";

export interface NavbarProps {
  xp: number;
  level: number;
  streak: number;
  xpProgress: number;
  xpAnimation?: boolean;
  selectedLanguage: Language;
  onLanguageChange: (lang: Language) => void;
  showLanguageSelector?: boolean;
}

const languages: { value: Language; label: string; icon: string }[] = [
  { value: "python", label: "Python", icon: "Py" },
  { value: "javascript", label: "JavaScript", icon: "JS" },
  { value: "java", label: "Java", icon: "Jv" },
];

export function Navbar({
  xp,
  level,
  streak,
  xpProgress,
  xpAnimation,
  selectedLanguage,
  onLanguageChange,
  showLanguageSelector = true,
}: NavbarProps) {
  const { isAuthenticated, user } = useAuth();

  return (
    <header className="h-16 border-b bg-card flex items-center justify-between px-4 gap-4 sticky top-0 z-50">
      <div className="flex items-center gap-3">
        <Link href="/" className="flex items-center gap-2">
          <div className="w-9 h-9 rounded-md bg-primary flex items-center justify-center">
            <Code2 className="h-5 w-5 text-primary-foreground" />
          </div>
          <span className="font-semibold text-lg hidden sm:block" data-testid="text-logo">
            CodeQuest
          </span>
        </Link>
      </div>

      {showLanguageSelector && (
        <nav className="flex items-center gap-1" data-testid="nav-language-selector">
          {languages.map((lang) => (
            <button
              key={lang.value}
              onClick={() => onLanguageChange(lang.value)}
              className={cn(
                "px-3 py-1.5 rounded-md text-sm font-medium transition-colors",
                selectedLanguage === lang.value
                  ? "bg-primary text-primary-foreground"
                  : "text-muted-foreground hover-elevate"
              )}
              data-testid={`button-language-${lang.value}`}
            >
              <span className="sm:hidden">{lang.icon}</span>
              <span className="hidden sm:block">{lang.label}</span>
            </button>
          ))}
        </nav>
      )}

      <div className="flex items-center gap-3">
        {streak > 0 && (
          <Tooltip>
            <TooltipTrigger asChild>
              <div className="flex items-center gap-1.5 text-warning" data-testid="text-streak">
                <Flame className="h-4 w-4" />
                <span className="font-medium text-sm">{streak}</span>
              </div>
            </TooltipTrigger>
            <TooltipContent>
              <p>{streak} day streak!</p>
            </TooltipContent>
          </Tooltip>
        )}

        <div className="flex items-center gap-2" data-testid="xp-display">
          <Tooltip>
            <TooltipTrigger asChild>
              <div className="flex items-center gap-2">
                <Badge 
                  variant="secondary" 
                  className="gap-1 font-medium"
                  data-testid="badge-level"
                >
                  <Trophy className="h-3.5 w-3.5" />
                  Lv. {level}
                </Badge>
                <div className="hidden sm:flex items-center gap-2">
                  <div className="w-24 h-2 rounded-full bg-muted overflow-hidden">
                    <div 
                      className="h-full xp-gradient transition-all duration-300"
                      style={{ width: `${xpProgress}%` }}
                    />
                  </div>
                  <span 
                    className={cn(
                      "text-sm font-medium flex items-center gap-1 min-w-[60px]",
                      xpAnimation && "animate-xp-pop text-success"
                    )}
                    data-testid="text-xp"
                  >
                    <Zap className="h-3.5 w-3.5" />
                    {xp} XP
                  </span>
                </div>
              </div>
            </TooltipTrigger>
            <TooltipContent>
              <p>{Math.round(xpProgress)}% to Level {level + 1}</p>
            </TooltipContent>
          </Tooltip>
        </div>

        {isAuthenticated && (
          <>
            <Tooltip>
              <TooltipTrigger asChild>
                <Button variant="ghost" size="icon" asChild data-testid="button-submissions">
                  <Link href="/submissions">
                    <History className="h-4 w-4" />
                  </Link>
                </Button>
              </TooltipTrigger>
              <TooltipContent>
                <p>Submission History</p>
              </TooltipContent>
            </Tooltip>

            <Tooltip>
              <TooltipTrigger asChild>
                <Button variant="ghost" size="icon" asChild data-testid="button-leaderboard">
                  <Link href="/leaderboard">
                    <Medal className="h-4 w-4" />
                  </Link>
                </Button>
              </TooltipTrigger>
              <TooltipContent>
                <p>Leaderboard</p>
              </TooltipContent>
            </Tooltip>

            <Tooltip>
              <TooltipTrigger asChild>
                <Button variant="ghost" size="icon" asChild data-testid="button-collaborate">
                  <Link href="/collaborate">
                    <Users className="h-4 w-4" />
                  </Link>
                </Button>
              </TooltipTrigger>
              <TooltipContent>
                <p>Collaborate</p>
              </TooltipContent>
            </Tooltip>
          </>
        )}

        <ThemeToggle />

        {isAuthenticated ? (
          <Tooltip>
            <TooltipTrigger asChild>
              <Button variant="ghost" size="icon" asChild data-testid="button-logout">
                <a href="/api/logout">
                  <LogOut className="h-4 w-4" />
                </a>
              </Button>
            </TooltipTrigger>
            <TooltipContent>
              <p>Sign Out</p>
            </TooltipContent>
          </Tooltip>
        ) : (
          <Button size="sm" asChild data-testid="button-login">
            <a href="/api/login">Sign In</a>
          </Button>
        )}
      </div>
    </header>
  );
}
