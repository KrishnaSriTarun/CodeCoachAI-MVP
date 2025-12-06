import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useAuth } from "@/hooks/useAuth";
import { Link } from "wouter";
import { Navbar } from "@/components/navbar";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { ArrowLeft, Trophy, Medal, Award, Calendar, Clock } from "lucide-react";
import type { User } from "@shared/schema";

type TimeFilter = "all" | "weekly";

export default function LeaderboardPage() {
  const { user: currentUser } = useAuth();
  const [timeFilter, setTimeFilter] = useState<TimeFilter>("all");
  
  const { data: leaderboard, isLoading } = useQuery<User[]>({
    queryKey: ["/api/leaderboard", timeFilter],
    queryFn: async () => {
      const res = await fetch(`/api/leaderboard?filter=${timeFilter}`, {
        credentials: "include",
      });
      if (!res.ok) throw new Error("Failed to fetch leaderboard");
      return res.json();
    },
  });

  const getRankIcon = (rank: number) => {
    switch (rank) {
      case 1: return <Trophy className="h-5 w-5 text-yellow-500" />;
      case 2: return <Medal className="h-5 w-5 text-gray-400" />;
      case 3: return <Award className="h-5 w-5 text-amber-600" />;
      default: return <span className="text-muted-foreground font-medium w-5 text-center">{rank}</span>;
    }
  };

  const getUserInitials = (user: User) => {
    if (user.firstName && user.lastName) {
      return `${user.firstName[0]}${user.lastName[0]}`.toUpperCase();
    }
    if (user.email) {
      return user.email[0].toUpperCase();
    }
    return "U";
  };

  const getUserName = (user: User) => {
    if (user.firstName && user.lastName) {
      return `${user.firstName} ${user.lastName}`;
    }
    if (user.firstName) return user.firstName;
    if (user.email) return user.email.split("@")[0];
    return "Anonymous User";
  };

  return (
    <div className="min-h-screen bg-background" data-testid="leaderboard-page">
      <Navbar
        xp={currentUser?.xp || 0}
        level={currentUser?.level || 1}
        streak={currentUser?.streak || 0}
        xpProgress={((currentUser?.xp || 0) % 100) / 100}
        xpAnimation={false}
        selectedLanguage="python"
        onLanguageChange={() => {}}
        showLanguageSelector={false}
      />

      <div className="container mx-auto px-4 py-8 max-w-3xl">
        <div className="flex items-center gap-4 mb-8">
          <Button variant="ghost" size="icon" asChild>
            <Link href="/">
              <ArrowLeft className="h-5 w-5" />
            </Link>
          </Button>
          <div className="flex-1">
            <h1 className="text-2xl font-bold" data-testid="text-leaderboard-title">Leaderboard</h1>
            <p className="text-muted-foreground">Top coders ranked by XP</p>
          </div>
        </div>

        <div className="flex gap-2 mb-6">
          <Button
            variant={timeFilter === "all" ? "default" : "outline"}
            size="sm"
            onClick={() => setTimeFilter("all")}
            data-testid="button-filter-all"
            className="toggle-elevate"
          >
            <Clock className="h-4 w-4 mr-2" />
            All Time
          </Button>
          <Button
            variant={timeFilter === "weekly" ? "default" : "outline"}
            size="sm"
            onClick={() => setTimeFilter("weekly")}
            data-testid="button-filter-weekly"
            className="toggle-elevate"
          >
            <Calendar className="h-4 w-4 mr-2" />
            This Week
          </Button>
        </div>

        {isLoading ? (
          <Card>
            <CardContent className="p-6">
              <div className="space-y-4">
                {[1, 2, 3, 4, 5].map((i) => (
                  <div key={i} className="flex items-center gap-4 animate-pulse">
                    <div className="h-10 w-10 bg-muted rounded-full" />
                    <div className="flex-1">
                      <div className="h-4 bg-muted rounded w-1/3 mb-2" />
                      <div className="h-3 bg-muted rounded w-1/4" />
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        ) : leaderboard && leaderboard.length > 0 ? (
          <Card>
            <CardHeader className="flex flex-row items-center justify-between gap-4">
              <CardTitle className="flex items-center gap-2">
                <Trophy className="h-5 w-5 text-primary" />
                {timeFilter === "all" ? "All-Time Leaders" : "Weekly Leaders"}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-1">
                {leaderboard.map((user, index) => {
                  const rank = index + 1;
                  const isCurrentUser = currentUser?.id === user.id;
                  
                  return (
                    <div
                      key={user.id}
                      className={`flex items-center gap-4 p-3 rounded-md ${
                        isCurrentUser ? "bg-primary/5" : ""
                      }`}
                      data-testid={`row-leaderboard-${user.id}`}
                    >
                      <div className="w-8 flex justify-center">
                        {getRankIcon(rank)}
                      </div>
                      <Avatar className="h-10 w-10">
                        <AvatarImage src={user.profileImageUrl || undefined} />
                        <AvatarFallback>{getUserInitials(user)}</AvatarFallback>
                      </Avatar>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-medium truncate">
                            {getUserName(user)}
                          </span>
                          {isCurrentUser && (
                            <Badge variant="secondary" className="text-xs">You</Badge>
                          )}
                        </div>
                        <div className="text-sm text-muted-foreground">
                          Level {user.level} · {user.questionsCompleted} problems solved
                        </div>
                      </div>
                      <div className="text-right">
                        <div className="font-bold text-primary">{user.xp} XP</div>
                        {user.streak > 0 && (
                          <div className="text-xs text-muted-foreground">
                            {user.streak} day streak
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </CardContent>
          </Card>
        ) : (
          <Card>
            <CardContent className="py-12 text-center">
              <Trophy className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
              <h3 className="font-semibold mb-2">
                {timeFilter === "all" ? "No rankings yet" : "No activity this week"}
              </h3>
              <p className="text-muted-foreground mb-4">
                {timeFilter === "all" 
                  ? "Be the first to earn XP and claim the top spot!"
                  : "No one has solved problems this week yet. Be the first!"}
              </p>
              <Button asChild>
                <Link href="/">Start Coding</Link>
              </Button>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}
