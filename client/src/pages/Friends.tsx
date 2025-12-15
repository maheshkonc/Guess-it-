import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";
import { Navbar } from "@/components/Navbar";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Users, UserPlus, Search, Check, X, Star, Trophy } from "lucide-react";
import { queryClient, apiRequest } from "@/lib/queryClient";
import type { User, Friendship } from "@shared/schema";

interface FriendRequest extends Friendship {
  sender: User;
}

export default function Friends() {
  const { user, isAuthenticated, isLoading: authLoading } = useAuth();
  const { toast } = useToast();
  const [searchQuery, setSearchQuery] = useState("");

  const { data: friends, isLoading: friendsLoading } = useQuery<User[]>({
    queryKey: ["/api/friends"],
    enabled: isAuthenticated,
  });

  const { data: requests, isLoading: requestsLoading } = useQuery<FriendRequest[]>({
    queryKey: ["/api/friends/requests"],
    enabled: isAuthenticated,
  });

  const { data: friendsLeaderboard } = useQuery<User[]>({
    queryKey: ["/api/friends/leaderboard"],
    enabled: isAuthenticated,
  });

  const { data: searchResults, isLoading: searchLoading } = useQuery<User[]>({
    queryKey: ["/api/users/search", searchQuery],
    enabled: isAuthenticated && searchQuery.length >= 2,
  });

  const sendRequestMutation = useMutation({
    mutationFn: async (receiverId: string) => {
      return apiRequest("POST", "/api/friends/request", { receiverId });
    },
    onSuccess: () => {
      toast({ title: "Friend request sent!" });
      queryClient.invalidateQueries({ queryKey: ["/api/users/search", searchQuery] });
      queryClient.invalidateQueries({ queryKey: ["/api/friends/requests"] });
    },
    onError: (error: Error) => {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    },
  });

  const acceptRequestMutation = useMutation({
    mutationFn: async (id: number) => {
      return apiRequest("POST", `/api/friends/accept/${id}`);
    },
    onSuccess: () => {
      toast({ title: "Friend request accepted!" });
      queryClient.invalidateQueries({ queryKey: ["/api/friends"] });
      queryClient.invalidateQueries({ queryKey: ["/api/friends/requests"] });
      queryClient.invalidateQueries({ queryKey: ["/api/friends/leaderboard"] });
    },
  });

  const rejectRequestMutation = useMutation({
    mutationFn: async (id: number) => {
      return apiRequest("POST", `/api/friends/reject/${id}`);
    },
    onSuccess: () => {
      toast({ title: "Friend request rejected" });
      queryClient.invalidateQueries({ queryKey: ["/api/friends/requests"] });
    },
  });

  const getDisplayName = (u: User) =>
    u.firstName || u.email?.split("@")[0] || "User";

  const getInitials = (u: User) => {
    if (u.firstName) return u.firstName.charAt(0).toUpperCase();
    if (u.email) return u.email.charAt(0).toUpperCase();
    return "?";
  };

  if (authLoading) {
    return (
      <div className="min-h-screen bg-background">
        <Navbar user={user} />
        <main className="pt-24 pb-16 px-4">
          <div className="max-w-4xl mx-auto">
            <Skeleton className="h-48 w-full" />
          </div>
        </main>
      </div>
    );
  }

  if (!isAuthenticated) {
    window.location.href = "/api/login";
    return null;
  }

  return (
    <div className="min-h-screen bg-background">
      <Navbar user={user} />

      <main className="pt-24 pb-16 px-4 sm:px-8">
        <div className="max-w-4xl mx-auto">
          <div className="text-center mb-8">
            <div className="flex justify-center mb-4">
              <div className="w-16 h-16 rounded-full bg-gradient-to-br from-blue-400 to-indigo-500 flex items-center justify-center shadow-lg shadow-blue-500/30">
                <Users className="w-8 h-8 text-white" />
              </div>
            </div>
            <h1 className="font-display font-bold text-3xl sm:text-4xl mb-2" data-testid="text-friends-title">
              Friends
            </h1>
            <p className="text-muted-foreground">
              Connect with other fans and compare scores!
            </p>
          </div>

          <Tabs defaultValue="friends" className="space-y-6">
            <TabsList className="grid w-full grid-cols-3">
              <TabsTrigger value="friends" data-testid="tab-friends">
                Friends {friends && friends.length > 0 && `(${friends.length})`}
              </TabsTrigger>
              <TabsTrigger value="requests" data-testid="tab-requests">
                Requests {requests && requests.length > 0 && `(${requests.length})`}
              </TabsTrigger>
              <TabsTrigger value="find" data-testid="tab-find">
                Find Friends
              </TabsTrigger>
            </TabsList>

            <TabsContent value="friends" className="space-y-4">
              {friendsLoading ? (
                <Card>
                  <CardContent className="p-6 space-y-4">
                    {Array.from({ length: 3 }).map((_, i) => (
                      <div key={i} className="flex items-center gap-4">
                        <Skeleton className="w-12 h-12 rounded-full" />
                        <Skeleton className="flex-1 h-6" />
                        <Skeleton className="w-20 h-8" />
                      </div>
                    ))}
                  </CardContent>
                </Card>
              ) : friends && friends.length > 0 ? (
                <>
                  <Card>
                    <CardHeader>
                      <CardTitle className="flex items-center gap-2">
                        <Trophy className="w-5 h-5 text-amber-500" />
                        Friend Leaderboard
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-3">
                      {friendsLeaderboard?.map((friend, index) => (
                        <div
                          key={friend.id}
                          className={`flex items-center gap-4 p-3 rounded-lg ${
                            friend.id === user?.id ? "bg-primary/10" : "bg-muted/50"
                          }`}
                          data-testid={`friend-leaderboard-${friend.id}`}
                        >
                          <span className="w-8 text-center font-bold text-lg">
                            {index + 1}
                          </span>
                          <Avatar>
                            <AvatarImage src={friend.profileImageUrl || undefined} />
                            <AvatarFallback>{getInitials(friend)}</AvatarFallback>
                          </Avatar>
                          <div className="flex-1">
                            <p className="font-medium">
                              {getDisplayName(friend)}
                              {friend.id === user?.id && " (You)"}
                            </p>
                          </div>
                          <div className="flex items-center gap-1">
                            <Star className="w-4 h-4 text-amber-500 fill-amber-500" />
                            <span className="font-semibold">{friend.totalStars || 0}</span>
                          </div>
                        </div>
                      ))}
                    </CardContent>
                  </Card>

                  <Card>
                    <CardHeader>
                      <CardTitle>Your Friends</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-3">
                      {friends.map((friend) => (
                        <div
                          key={friend.id}
                          className="flex items-center gap-4 p-3 rounded-lg bg-muted/50"
                          data-testid={`friend-${friend.id}`}
                        >
                          <Avatar>
                            <AvatarImage src={friend.profileImageUrl || undefined} />
                            <AvatarFallback>{getInitials(friend)}</AvatarFallback>
                          </Avatar>
                          <div className="flex-1">
                            <p className="font-medium">{getDisplayName(friend)}</p>
                            <p className="text-sm text-muted-foreground">
                              {friend.totalStars || 0} stars
                            </p>
                          </div>
                        </div>
                      ))}
                    </CardContent>
                  </Card>
                </>
              ) : (
                <Card>
                  <CardContent className="p-12 text-center">
                    <Users className="w-16 h-16 text-muted-foreground/50 mx-auto mb-4" />
                    <h3 className="font-display font-semibold text-xl mb-2">
                      No Friends Yet
                    </h3>
                    <p className="text-muted-foreground mb-4">
                      Find and add friends to compare scores!
                    </p>
                  </CardContent>
                </Card>
              )}
            </TabsContent>

            <TabsContent value="requests" className="space-y-4">
              {requestsLoading ? (
                <Card>
                  <CardContent className="p-6 space-y-4">
                    {Array.from({ length: 2 }).map((_, i) => (
                      <div key={i} className="flex items-center gap-4">
                        <Skeleton className="w-12 h-12 rounded-full" />
                        <Skeleton className="flex-1 h-6" />
                        <Skeleton className="w-24 h-8" />
                      </div>
                    ))}
                  </CardContent>
                </Card>
              ) : requests && requests.length > 0 ? (
                <Card>
                  <CardHeader>
                    <CardTitle>Pending Requests</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    {requests.map((request) => (
                      <div
                        key={request.id}
                        className="flex items-center gap-4 p-3 rounded-lg bg-muted/50"
                        data-testid={`request-${request.id}`}
                      >
                        <Avatar>
                          <AvatarImage src={request.sender.profileImageUrl || undefined} />
                          <AvatarFallback>{getInitials(request.sender)}</AvatarFallback>
                        </Avatar>
                        <div className="flex-1">
                          <p className="font-medium">{getDisplayName(request.sender)}</p>
                          <p className="text-sm text-muted-foreground">
                            Wants to be your friend
                          </p>
                        </div>
                        <div className="flex gap-2">
                          <Button
                            size="sm"
                            onClick={() => acceptRequestMutation.mutate(request.id)}
                            disabled={acceptRequestMutation.isPending}
                            data-testid={`button-accept-${request.id}`}
                          >
                            <Check className="w-4 h-4" />
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => rejectRequestMutation.mutate(request.id)}
                            disabled={rejectRequestMutation.isPending}
                            data-testid={`button-reject-${request.id}`}
                          >
                            <X className="w-4 h-4" />
                          </Button>
                        </div>
                      </div>
                    ))}
                  </CardContent>
                </Card>
              ) : (
                <Card>
                  <CardContent className="p-12 text-center">
                    <UserPlus className="w-16 h-16 text-muted-foreground/50 mx-auto mb-4" />
                    <h3 className="font-display font-semibold text-xl mb-2">
                      No Pending Requests
                    </h3>
                    <p className="text-muted-foreground">
                      You don't have any friend requests right now.
                    </p>
                  </CardContent>
                </Card>
              )}
            </TabsContent>

            <TabsContent value="find" className="space-y-4">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Search className="w-5 h-5" />
                    Find Users
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="relative">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                    <Input
                      placeholder="Search by name or email..."
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      className="pl-10"
                      data-testid="input-search-users"
                    />
                  </div>

                  {searchQuery.length >= 2 && (
                    <div className="space-y-3">
                      {searchLoading ? (
                        Array.from({ length: 3 }).map((_, i) => (
                          <div key={i} className="flex items-center gap-4">
                            <Skeleton className="w-12 h-12 rounded-full" />
                            <Skeleton className="flex-1 h-6" />
                            <Skeleton className="w-24 h-8" />
                          </div>
                        ))
                      ) : searchResults && searchResults.length > 0 ? (
                        searchResults.map((searchUser) => {
                          const isFriend = friends?.some((f) => f.id === searchUser.id);
                          return (
                            <div
                              key={searchUser.id}
                              className="flex items-center gap-4 p-3 rounded-lg bg-muted/50"
                              data-testid={`search-result-${searchUser.id}`}
                            >
                              <Avatar>
                                <AvatarImage src={searchUser.profileImageUrl || undefined} />
                                <AvatarFallback>{getInitials(searchUser)}</AvatarFallback>
                              </Avatar>
                              <div className="flex-1">
                                <p className="font-medium">{getDisplayName(searchUser)}</p>
                                <p className="text-sm text-muted-foreground">
                                  {searchUser.totalStars || 0} stars
                                </p>
                              </div>
                              {isFriend ? (
                                <span className="text-sm text-muted-foreground">Already friends</span>
                              ) : (
                                <Button
                                  size="sm"
                                  onClick={() => sendRequestMutation.mutate(searchUser.id)}
                                  disabled={sendRequestMutation.isPending}
                                  data-testid={`button-add-${searchUser.id}`}
                                >
                                  <UserPlus className="w-4 h-4 mr-2" />
                                  Add
                                </Button>
                              )}
                            </div>
                          );
                        })
                      ) : (
                        <p className="text-center text-muted-foreground py-4">
                          No users found matching "{searchQuery}"
                        </p>
                      )}
                    </div>
                  )}

                  {searchQuery.length > 0 && searchQuery.length < 2 && (
                    <p className="text-center text-muted-foreground py-4">
                      Type at least 2 characters to search
                    </p>
                  )}
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>
        </div>
      </main>
    </div>
  );
}
