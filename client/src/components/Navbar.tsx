import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { ThemeToggle } from "./ThemeToggle";
import { Star, Trophy, User, LogOut, Gamepad2, ShieldCheck, Users, Brain } from "lucide-react";
import { Link, useLocation } from "wouter";
import type { User as UserType } from "@shared/schema";

interface NavbarProps {
  user?: UserType;
}

export function Navbar({ user }: NavbarProps) {
  const [location] = useLocation();

  const displayName = user?.firstName || user?.email?.split("@")[0] || "User";

  return (
    <header className="fixed top-0 left-0 right-0 z-50 h-16 bg-background/80 backdrop-blur-md border-b">
      <div className="max-w-7xl mx-auto h-full px-4 sm:px-8 flex items-center justify-between gap-4">
        <Link href="/" className="flex items-center gap-2" data-testid="link-home">
          <Gamepad2 className="w-7 h-7 text-primary" />
          <span className="font-display font-bold text-lg hidden sm:block">
            Games
          </span>
        </Link>

        <nav className="flex items-center gap-2 sm:gap-4">
          {user && (
            <Link href="/mind-reading">
              <Button
                variant={location === "/mind-reading" ? "secondary" : "ghost"}
                size="sm"
                className="gap-2"
                data-testid="link-mind-reading"
              >
                <Brain className="w-4 h-4" />
                <span className="hidden sm:inline">Mind Reading</span>
              </Button>
            </Link>
          )}

          <Link href="/leaderboard">
            <Button
              variant={location === "/leaderboard" ? "secondary" : "ghost"}
              size="sm"
              className="gap-2"
              data-testid="link-leaderboard"
            >
              <Trophy className="w-4 h-4" />
              <span className="hidden sm:inline">Leaderboard</span>
            </Button>
          </Link>

          {user && (
            <Link href="/friends">
              <Button
                variant={location === "/friends" ? "secondary" : "ghost"}
                size="sm"
                className="gap-2"
                data-testid="link-friends"
              >
                <Users className="w-4 h-4" />
                <span className="hidden sm:inline">Friends</span>
              </Button>
            </Link>
          )}

          {user && (
            <div
              className="flex items-center gap-1.5 bg-gradient-to-r from-amber-500/20 to-orange-500/10 px-3 py-1.5 rounded-full"
              data-testid="badge-total-stars"
            >
              <Star className="w-4 h-4 fill-amber-500 text-amber-500" />
              <span className="font-display font-bold text-amber-600 dark:text-amber-400 text-sm">
                {user.totalStars || 0}
              </span>
            </div>
          )}

          <ThemeToggle />

          {user && (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button
                  variant="ghost"
                  className="relative h-9 w-9 rounded-full"
                  data-testid="button-user-menu"
                >
                  <Avatar className="h-9 w-9">
                    <AvatarImage
                      src={user.profileImageUrl || undefined}
                      alt={displayName}
                      className="object-cover"
                    />
                    <AvatarFallback className="bg-primary/10 text-primary font-semibold">
                      {displayName.charAt(0).toUpperCase()}
                    </AvatarFallback>
                  </Avatar>
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-56">
                <div className="px-2 py-1.5">
                  <p className="font-medium">{displayName}</p>
                  {user.email && (
                    <p className="text-sm text-muted-foreground truncate">
                      {user.email}
                    </p>
                  )}
                </div>
                <DropdownMenuSeparator />
                <Link href="/profile">
                  <DropdownMenuItem
                    className="cursor-pointer gap-2"
                    data-testid="link-profile"
                  >
                    <User className="w-4 h-4" />
                    Profile
                  </DropdownMenuItem>
                </Link>
                <Link href="/friends">
                  <DropdownMenuItem
                    className="cursor-pointer gap-2"
                    data-testid="link-friends-menu"
                  >
                    <Users className="w-4 h-4" />
                    Friends
                  </DropdownMenuItem>
                </Link>
                <Link href="/mind-reading">
                  <DropdownMenuItem
                    className="cursor-pointer gap-2"
                    data-testid="link-mind-reading-menu"
                  >
                    <Brain className="w-4 h-4" />
                    Mind Reading
                  </DropdownMenuItem>
                </Link>
                {user.isAdmin && (
                  <Link href="/admin">
                    <DropdownMenuItem
                      className="cursor-pointer gap-2"
                      data-testid="link-admin"
                    >
                      <ShieldCheck className="w-4 h-4" />
                      Admin Panel
                    </DropdownMenuItem>
                  </Link>
                )}
                <DropdownMenuSeparator />
                <DropdownMenuItem
                  className="cursor-pointer gap-2 text-destructive focus:text-destructive"
                  onClick={() => {
                    const form = document.createElement('form');
                    form.method = 'POST';
                    form.action = '/api/auth/logout';
                    document.body.appendChild(form);
                    form.submit();
                  }}
                  data-testid="link-logout"
                >
                  <LogOut className="w-4 h-4" />
                  Log out
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          )}
        </nav>
      </div>
    </header>
  );
}
