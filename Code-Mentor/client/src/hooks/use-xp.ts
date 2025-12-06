import { useState, useEffect, useCallback } from "react";
import type { UserProgress } from "@shared/schema";
import { XP_PER_LEVEL } from "@shared/schema";

const STORAGE_KEY = "codequest-progress";

const defaultProgress: UserProgress = {
  xp: 0,
  level: 1,
  questionsCompleted: 0,
  streak: 0,
  lastActiveDate: undefined,
  completedQuestionIds: [],
};

function calculateLevel(xp: number): number {
  return Math.floor(xp / XP_PER_LEVEL) + 1;
}

function getXpForCurrentLevel(xp: number): number {
  return xp % XP_PER_LEVEL;
}

function loadProgress(): UserProgress {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored) {
      const parsed = JSON.parse(stored);
      // Check and update streak
      const today = new Date().toDateString();
      const lastActive = parsed.lastActiveDate;
      
      if (lastActive) {
        const lastDate = new Date(lastActive);
        const todayDate = new Date(today);
        const diffDays = Math.floor((todayDate.getTime() - lastDate.getTime()) / (1000 * 60 * 60 * 24));
        
        if (diffDays > 1) {
          // Streak broken
          parsed.streak = 0;
        }
      }
      
      return parsed;
    }
  } catch (error) {
    console.error("Failed to load progress:", error);
  }
  return defaultProgress;
}

function saveProgress(progress: UserProgress): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
  } catch (error) {
    console.error("Failed to save progress:", error);
  }
}

export function useXp() {
  const [progress, setProgress] = useState<UserProgress>(loadProgress);
  const [xpAnimation, setXpAnimation] = useState(false);
  const [levelUpAnimation, setLevelUpAnimation] = useState(false);

  useEffect(() => {
    saveProgress(progress);
  }, [progress]);

  const addXp = useCallback((amount: number, questionId?: string) => {
    setProgress((prev) => {
      const newXp = prev.xp + amount;
      const newLevel = calculateLevel(newXp);
      const today = new Date().toDateString();
      
      // Check if leveled up
      if (newLevel > prev.level) {
        setLevelUpAnimation(true);
        setTimeout(() => setLevelUpAnimation(false), 2000);
      }

      // Update streak
      let newStreak = prev.streak;
      if (prev.lastActiveDate !== today) {
        const lastDate = prev.lastActiveDate ? new Date(prev.lastActiveDate) : null;
        const todayDate = new Date(today);
        
        if (lastDate) {
          const diffDays = Math.floor((todayDate.getTime() - lastDate.getTime()) / (1000 * 60 * 60 * 24));
          if (diffDays === 1) {
            newStreak = prev.streak + 1;
          } else if (diffDays > 1) {
            newStreak = 1;
          }
        } else {
          newStreak = 1;
        }
      }

      const completedIds = questionId && !prev.completedQuestionIds.includes(questionId)
        ? [...prev.completedQuestionIds, questionId]
        : prev.completedQuestionIds;

      return {
        xp: newXp,
        level: newLevel,
        questionsCompleted: completedIds.length,
        streak: newStreak,
        lastActiveDate: today,
        completedQuestionIds: completedIds,
      };
    });

    // Trigger XP animation
    setXpAnimation(true);
    setTimeout(() => setXpAnimation(false), 300);
  }, []);

  const resetProgress = useCallback(() => {
    setProgress(defaultProgress);
  }, []);

  const isQuestionCompleted = useCallback((questionId: string) => {
    return progress.completedQuestionIds.includes(questionId);
  }, [progress.completedQuestionIds]);

  return {
    progress,
    addXp,
    resetProgress,
    isQuestionCompleted,
    xpAnimation,
    levelUpAnimation,
    xpForCurrentLevel: getXpForCurrentLevel(progress.xp),
    xpToNextLevel: XP_PER_LEVEL,
    xpProgress: (getXpForCurrentLevel(progress.xp) / XP_PER_LEVEL) * 100,
  };
}
