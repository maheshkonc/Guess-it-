import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useLocation } from "wouter";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";
import { Navbar } from "@/components/Navbar";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { 
  Plus, 
  Pencil, 
  Trash2, 
  Tv, 
  HelpCircle, 
  Users, 
  Award,
  ArrowLeft,
  Shield,
  ShieldCheck,
  Save,
  X,
  Search,
  Sparkles,
  Link as LinkIcon,
  Loader2,
  RefreshCw
} from "lucide-react";
import { queryClient, apiRequest } from "@/lib/queryClient";
import type { Show, Question, User, Badge as BadgeType } from "@shared/schema";

type AdminTab = "shows" | "questions" | "users" | "badges";

export default function Admin() {
  const { user, isLoading: authLoading, isAuthenticated } = useAuth();
  const [, navigate] = useLocation();
  const { toast } = useToast();
  const [activeTab, setActiveTab] = useState<AdminTab>("shows");
  const [selectedShowId, setSelectedShowId] = useState<number | null>(null);

  if (authLoading) {
    return (
      <div className="min-h-screen bg-background">
        <Navbar user={user} />
        <main className="pt-24 pb-16 px-4">
          <div className="max-w-6xl mx-auto">
            <Skeleton className="h-8 w-48 mb-6" />
            <Skeleton className="h-64 w-full" />
          </div>
        </main>
      </div>
    );
  }

  if (!isAuthenticated || !user?.isAdmin) {
    return (
      <div className="min-h-screen bg-background">
        <Navbar user={user} />
        <main className="pt-24 pb-16 px-4 flex items-center justify-center">
          <Card className="w-full max-w-md">
            <CardContent className="p-8 text-center">
              <Shield className="w-16 h-16 text-muted-foreground/50 mx-auto mb-4" />
              <h2 className="font-display font-bold text-xl mb-4">
                Admin Access Required
              </h2>
              <p className="text-muted-foreground mb-6">
                You don't have permission to access the admin panel.
              </p>
              <Button onClick={() => navigate("/")} data-testid="button-go-home">
                Go Back Home
              </Button>
            </CardContent>
          </Card>
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <Navbar user={user} />

      <main className="pt-24 pb-16 px-4 sm:px-8">
        <div className="max-w-6xl mx-auto">
          <div className="flex items-center gap-4 mb-8">
            <Button
              variant="ghost"
              onClick={() => navigate("/")}
              data-testid="button-back"
            >
              <ArrowLeft className="w-4 h-4 mr-2" />
              Back
            </Button>
            <div>
              <h1 className="font-display font-bold text-2xl" data-testid="text-admin-title">
                Admin Panel
              </h1>
              <p className="text-muted-foreground text-sm">
                Manage shows, questions, users, and badges
              </p>
            </div>
          </div>

          <Tabs value={activeTab} onValueChange={(v) => setActiveTab(v as AdminTab)}>
            <TabsList className="mb-6">
              <TabsTrigger value="shows" className="gap-2" data-testid="tab-shows">
                <Tv className="w-4 h-4" />
                Shows
              </TabsTrigger>
              <TabsTrigger value="questions" className="gap-2" data-testid="tab-questions">
                <HelpCircle className="w-4 h-4" />
                Questions
              </TabsTrigger>
              <TabsTrigger value="users" className="gap-2" data-testid="tab-users">
                <Users className="w-4 h-4" />
                Users
              </TabsTrigger>
              <TabsTrigger value="badges" className="gap-2" data-testid="tab-badges">
                <Award className="w-4 h-4" />
                Badges
              </TabsTrigger>
            </TabsList>

            <TabsContent value="shows">
              <ShowsManager />
            </TabsContent>

            <TabsContent value="questions">
              <QuestionsManager 
                selectedShowId={selectedShowId} 
                setSelectedShowId={setSelectedShowId} 
              />
            </TabsContent>

            <TabsContent value="users">
              <UsersManager currentUserId={user.id} />
            </TabsContent>

            <TabsContent value="badges">
              <BadgesManager />
            </TabsContent>
          </Tabs>
        </div>
      </main>
    </div>
  );
}

interface JikanAnime {
  mal_id: number;
  title: string;
  title_english: string | null;
  images: { jpg: { image_url: string; large_image_url: string } };
  score: number | null;
  year: number | null;
}

interface TMDBResult {
  id: number;
  title?: string;
  name?: string;
  overview: string;
  poster_path: string | null;
  release_date?: string;
  first_air_date?: string;
  vote_average: number;
}

function ShowsManager() {
  const { toast } = useToast();
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingShow, setEditingShow] = useState<Show | null>(null);
  const [malDialogShow, setMalDialogShow] = useState<Show | null>(null);
  const [malSearchQuery, setMalSearchQuery] = useState("");
  const [malSearchResults, setMalSearchResults] = useState<JikanAnime[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  
  // TMDB linking state
  const [tmdbDialogShow, setTmdbDialogShow] = useState<Show | null>(null);
  const [tmdbSearchQuery, setTmdbSearchQuery] = useState("");
  const [tmdbSearchResults, setTmdbSearchResults] = useState<TMDBResult[]>([]);
  const [isTmdbSearching, setIsTmdbSearching] = useState(false);
  
  const [formData, setFormData] = useState({
    title: "",
    category: "anime",
    description: "",
    imageUrl: "",
  });


  const { data: shows, isLoading } = useQuery<Show[]>({
    queryKey: ["/api/shows"],
  });

  const createMutation = useMutation({
    mutationFn: (data: typeof formData) => apiRequest("POST", "/api/admin/shows", data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/shows"] });
      setIsDialogOpen(false);
      resetForm();
      toast({ title: "Show created successfully" });
    },
    onError: () => {
      toast({ title: "Failed to create show", variant: "destructive" });
    },
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, data }: { id: number; data: typeof formData }) =>
      apiRequest("PATCH", `/api/admin/shows/${id}`, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/shows"] });
      setIsDialogOpen(false);
      setEditingShow(null);
      resetForm();
      toast({ title: "Show updated successfully" });
    },
    onError: () => {
      toast({ title: "Failed to update show", variant: "destructive" });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: number) => apiRequest("DELETE", `/api/admin/shows/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/shows"] });
      toast({ title: "Show deleted successfully" });
    },
    onError: () => {
      toast({ title: "Failed to delete show", variant: "destructive" });
    },
  });

  const linkMalMutation = useMutation({
    mutationFn: ({ showId, malId }: { showId: number; malId: number }) =>
      apiRequest("POST", `/api/admin/shows/${showId}/link-mal`, { malId }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/shows"] });
      setMalDialogShow(null);
      setMalSearchResults([]);
      setMalSearchQuery("");
      toast({ title: "Linked to MyAnimeList successfully" });
    },
    onError: () => {
      toast({ title: "Failed to link to MyAnimeList", variant: "destructive" });
    },
  });

  const linkTmdbMutation = useMutation({
    mutationFn: ({ showId, tmdbId }: { showId: number; tmdbId: number }) =>
      apiRequest("POST", `/api/admin/shows/${showId}/link-tmdb`, { tmdbId }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/shows"] });
      setTmdbDialogShow(null);
      setTmdbSearchResults([]);
      setTmdbSearchQuery("");
      toast({ title: "Linked to TMDB successfully" });
    },
    onError: () => {
      toast({ title: "Failed to link to TMDB", variant: "destructive" });
    },
  });

  const generateQuestionsMutation = useMutation({
    mutationFn: (showId: number) =>
      apiRequest("POST", `/api/admin/shows/${showId}/generate-questions`),
    onSuccess: (data: any) => {
      queryClient.invalidateQueries({ queryKey: ["/api/shows"] });
      toast({ 
        title: "Questions generated successfully", 
        description: `Created ${data.generatedCount} questions from MAL data` 
      });
    },
    onError: (error: any) => {
      toast({ 
        title: "Failed to generate questions", 
        description: error?.message || "Please try again",
        variant: "destructive" 
      });
    },
  });

  const refreshImagesMutation = useMutation({
    mutationFn: () =>
      apiRequest("POST", "/api/admin/shows/refresh-images"),
    onSuccess: (data: any) => {
      queryClient.invalidateQueries({ queryKey: ["/api/shows"] });
      toast({ 
        title: "Images refreshed", 
        description: data.message 
      });
    },
    onError: () => {
      toast({ 
        title: "Failed to refresh images",
        variant: "destructive" 
      });
    },
  });

  const handleMalSearch = async () => {
    if (!malSearchQuery.trim()) return;
    setIsSearching(true);
    try {
      const response = await fetch(`/api/jikan/search?q=${encodeURIComponent(malSearchQuery)}`);
      if (response.ok) {
        const results = await response.json();
        setMalSearchResults(results);
      }
    } catch (error) {
      toast({ title: "Search failed", variant: "destructive" });
    } finally {
      setIsSearching(false);
    }
  };

  const handleTmdbSearch = async () => {
    if (!tmdbSearchQuery.trim() || !tmdbDialogShow) return;
    setIsTmdbSearching(true);
    try {
      const isMovie = tmdbDialogShow.category === "movie";
      const endpoint = isMovie ? "/api/tmdb/search/movies" : "/api/tmdb/search/tv";
      const response = await fetch(`${endpoint}?q=${encodeURIComponent(tmdbSearchQuery)}`);
      if (response.ok) {
        const results = await response.json();
        setTmdbSearchResults(results);
      }
    } catch (error) {
      toast({ title: "TMDB search failed", variant: "destructive" });
    } finally {
      setIsTmdbSearching(false);
    }
  };

  const resetForm = () => {
    setFormData({ title: "", category: "anime", description: "", imageUrl: "" });
  };

  const handleEdit = (show: Show) => {
    setEditingShow(show);
    setFormData({
      title: show.title,
      category: show.category,
      description: show.description || "",
      imageUrl: show.imageUrl || "",
    });
    setIsDialogOpen(true);
  };

  const handleSubmit = () => {
    if (editingShow) {
      updateMutation.mutate({ id: editingShow.id, data: formData });
    } else {
      createMutation.mutate(formData);
    }
  };

  if (isLoading) {
    return (
      <div className="space-y-4">
        {Array.from({ length: 3 }).map((_, i) => (
          <Skeleton key={i} className="h-24 w-full" />
        ))}
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center flex-wrap gap-2">
        <h2 className="font-display font-semibold text-lg">All Shows ({shows?.length || 0})</h2>
        <div className="flex gap-2 flex-wrap">
          <Button 
            variant="outline"
            onClick={() => refreshImagesMutation.mutate()}
            disabled={refreshImagesMutation.isPending}
            data-testid="button-refresh-mal-images"
          >
            {refreshImagesMutation.isPending ? (
              <Loader2 className="w-4 h-4 mr-2 animate-spin" />
            ) : (
              <RefreshCw className="w-4 h-4 mr-2" />
            )}
            Refresh MAL Images
          </Button>
        <Dialog open={isDialogOpen} onOpenChange={(open) => {
          setIsDialogOpen(open);
          if (!open) {
            setEditingShow(null);
            resetForm();
          }
        }}>
          <DialogTrigger asChild>
            <Button data-testid="button-add-show">
              <Plus className="w-4 h-4 mr-2" />
              Add Show
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>{editingShow ? "Edit Show" : "Add New Show"}</DialogTitle>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <div className="space-y-2">
                <Label>Title</Label>
                <Input
                  value={formData.title}
                  onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                  placeholder="Show title"
                  data-testid="input-show-title"
                />
              </div>
              <div className="space-y-2">
                <Label>Category</Label>
                <Select
                  value={formData.category}
                  onValueChange={(v) => setFormData({ ...formData, category: v })}
                >
                  <SelectTrigger data-testid="select-show-category">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="anime">Anime</SelectItem>
                    <SelectItem value="movie">Movie</SelectItem>
                    <SelectItem value="tv_series">TV Series</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Description</Label>
                <Textarea
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  placeholder="Show description"
                  data-testid="input-show-description"
                />
              </div>
              <div className="space-y-2">
                <Label>Image URL</Label>
                <Input
                  value={formData.imageUrl}
                  onChange={(e) => setFormData({ ...formData, imageUrl: e.target.value })}
                  placeholder="https://example.com/image.jpg"
                  data-testid="input-show-image"
                />
              </div>
              <div className="flex justify-end gap-2">
                <Button variant="outline" onClick={() => setIsDialogOpen(false)}>
                  Cancel
                </Button>
                <Button 
                  onClick={handleSubmit}
                  disabled={!formData.title || createMutation.isPending || updateMutation.isPending}
                  data-testid="button-save-show"
                >
                  <Save className="w-4 h-4 mr-2" />
                  {editingShow ? "Update" : "Create"}
                </Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>
        </div>
      </div>

      <div className="grid gap-4">
        {shows?.map((show) => (
          <Card key={show.id} data-testid={`card-show-${show.id}`}>
            <CardContent className="p-4 flex items-center justify-between gap-4">
              <div className="flex items-center gap-4 flex-1 min-w-0">
                {show.imageUrl && (
                  <img
                    src={show.imageUrl}
                    alt={show.title}
                    className="w-16 h-16 object-cover rounded-md"
                  />
                )}
                <div className="min-w-0">
                  <h3 className="font-semibold truncate">{show.title}</h3>
                  <div className="flex items-center gap-2 mt-1 flex-wrap">
                    <Badge variant="secondary" className="capitalize">
                      {show.category.replace("_", " ")}
                    </Badge>
                    <span className="text-sm text-muted-foreground">
                      {show.totalQuestions || 0} questions
                    </span>
                    {show.category === "anime" && (
                      show.malId ? (
                        <Badge variant="outline" className="text-green-600 border-green-600">
                          MAL: {show.malId}
                        </Badge>
                      ) : (
                        <Badge variant="outline" className="text-amber-600 border-amber-600">
                          No MAL Link
                        </Badge>
                      )
                    )}
                    {(show.category === "movie" || show.category === "tv_series") && (
                      show.tmdbId ? (
                        <Badge variant="outline" className="text-green-600 border-green-600">
                          TMDB: {show.tmdbId}
                        </Badge>
                      ) : (
                        <Badge variant="outline" className="text-amber-600 border-amber-600">
                          No TMDB Link
                        </Badge>
                      )
                    )}
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-2 flex-wrap">
                {show.category === "anime" && (
                  <>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => {
                        setMalDialogShow(show);
                        setMalSearchQuery(show.title);
                      }}
                      data-testid={`button-link-mal-${show.id}`}
                    >
                      <LinkIcon className="w-4 h-4 mr-1" />
                      Link MAL
                    </Button>
                    {show.malId && (
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => generateQuestionsMutation.mutate(show.id)}
                        disabled={generateQuestionsMutation.isPending}
                        data-testid={`button-generate-questions-${show.id}`}
                      >
                        {generateQuestionsMutation.isPending ? (
                          <Loader2 className="w-4 h-4 mr-1 animate-spin" />
                        ) : (
                          <Sparkles className="w-4 h-4 mr-1" />
                        )}
                        Generate Q's
                      </Button>
                    )}
                  </>
                )}
                {(show.category === "movie" || show.category === "tv_series") && (
                  <>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => {
                        setTmdbDialogShow(show);
                        setTmdbSearchQuery(show.title);
                      }}
                      data-testid={`button-link-tmdb-${show.id}`}
                    >
                      <LinkIcon className="w-4 h-4 mr-1" />
                      Link TMDB
                    </Button>
                    {show.tmdbId && (
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => generateQuestionsMutation.mutate(show.id)}
                        disabled={generateQuestionsMutation.isPending}
                        data-testid={`button-generate-questions-${show.id}`}
                      >
                        {generateQuestionsMutation.isPending ? (
                          <Loader2 className="w-4 h-4 mr-1 animate-spin" />
                        ) : (
                          <Sparkles className="w-4 h-4 mr-1" />
                        )}
                        Generate Q's
                      </Button>
                    )}
                  </>
                )}
                <Button
                  size="icon"
                  variant="ghost"
                  onClick={() => handleEdit(show)}
                  data-testid={`button-edit-show-${show.id}`}
                >
                  <Pencil className="w-4 h-4" />
                </Button>
                <Button
                  size="icon"
                  variant="ghost"
                  onClick={() => deleteMutation.mutate(show.id)}
                  disabled={deleteMutation.isPending}
                  data-testid={`button-delete-show-${show.id}`}
                >
                  <Trash2 className="w-4 h-4 text-destructive" />
                </Button>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* MAL Linking Dialog */}
      <Dialog open={!!malDialogShow} onOpenChange={(open) => {
        if (!open) {
          setMalDialogShow(null);
          setMalSearchResults([]);
          setMalSearchQuery("");
        }
      }}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Link to MyAnimeList</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="flex gap-2">
              <Input
                value={malSearchQuery}
                onChange={(e) => setMalSearchQuery(e.target.value)}
                placeholder="Search anime on MyAnimeList..."
                onKeyDown={(e) => e.key === "Enter" && handleMalSearch()}
                data-testid="input-mal-search"
              />
              <Button 
                onClick={handleMalSearch} 
                disabled={isSearching}
                data-testid="button-mal-search"
              >
                {isSearching ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Search className="w-4 h-4" />
                )}
              </Button>
            </div>
            
            {malSearchResults.length > 0 && (
              <div className="max-h-80 overflow-y-auto space-y-2">
                {malSearchResults.map((anime) => (
                  <div
                    key={anime.mal_id}
                    className="flex items-center gap-3 p-3 rounded-lg bg-muted/50 hover-elevate cursor-pointer"
                    onClick={() => {
                      if (malDialogShow) {
                        linkMalMutation.mutate({ 
                          showId: malDialogShow.id, 
                          malId: anime.mal_id 
                        });
                      }
                    }}
                    data-testid={`mal-result-${anime.mal_id}`}
                  >
                    <img
                      src={anime.images.jpg.image_url}
                      alt={anime.title}
                      className="w-12 h-16 object-cover rounded"
                    />
                    <div className="flex-1 min-w-0">
                      <p className="font-medium truncate">
                        {anime.title_english || anime.title}
                      </p>
                      <p className="text-sm text-muted-foreground truncate">
                        {anime.title}
                      </p>
                      <div className="flex items-center gap-2 mt-1">
                        <Badge variant="outline">MAL ID: {anime.mal_id}</Badge>
                        {anime.score && (
                          <Badge variant="secondary">Score: {anime.score}</Badge>
                        )}
                        {anime.year && (
                          <span className="text-xs text-muted-foreground">{anime.year}</span>
                        )}
                      </div>
                    </div>
                    {linkMalMutation.isPending && (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    )}
                  </div>
                ))}
              </div>
            )}
            
            {malSearchResults.length === 0 && !isSearching && (
              <p className="text-center text-muted-foreground py-8">
                Search for an anime to link it to this show
              </p>
            )}
          </div>
        </DialogContent>
      </Dialog>

      {/* TMDB Linking Dialog */}
      <Dialog open={!!tmdbDialogShow} onOpenChange={(open) => {
        if (!open) {
          setTmdbDialogShow(null);
          setTmdbSearchResults([]);
          setTmdbSearchQuery("");
        }
      }}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Link to TMDB ({tmdbDialogShow?.category === "movie" ? "Movie" : "TV Series"})</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="flex gap-2">
              <Input
                value={tmdbSearchQuery}
                onChange={(e) => setTmdbSearchQuery(e.target.value)}
                placeholder={`Search ${tmdbDialogShow?.category === "movie" ? "movies" : "TV shows"} on TMDB...`}
                onKeyDown={(e) => e.key === "Enter" && handleTmdbSearch()}
                data-testid="input-tmdb-search"
              />
              <Button 
                onClick={handleTmdbSearch} 
                disabled={isTmdbSearching}
                data-testid="button-tmdb-search"
              >
                {isTmdbSearching ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Search className="w-4 h-4" />
                )}
              </Button>
            </div>
            
            {tmdbSearchResults.length > 0 && (
              <div className="max-h-80 overflow-y-auto space-y-2">
                {tmdbSearchResults.map((result) => (
                  <div
                    key={result.id}
                    className="flex items-center gap-3 p-3 rounded-lg bg-muted/50 hover-elevate cursor-pointer"
                    onClick={() => {
                      if (tmdbDialogShow) {
                        linkTmdbMutation.mutate({ 
                          showId: tmdbDialogShow.id, 
                          tmdbId: result.id 
                        });
                      }
                    }}
                    data-testid={`tmdb-result-${result.id}`}
                  >
                    {result.poster_path ? (
                      <img
                        src={`https://image.tmdb.org/t/p/w92${result.poster_path}`}
                        alt={result.title || result.name || ""}
                        className="w-12 h-16 object-cover rounded"
                      />
                    ) : (
                      <div className="w-12 h-16 bg-muted rounded flex items-center justify-center">
                        <span className="text-xs text-muted-foreground">No img</span>
                      </div>
                    )}
                    <div className="flex-1 min-w-0">
                      <p className="font-medium truncate">
                        {result.title || result.name}
                      </p>
                      <p className="text-sm text-muted-foreground line-clamp-2">
                        {result.overview?.slice(0, 100)}...
                      </p>
                      <div className="flex items-center gap-2 mt-1">
                        <Badge variant="outline">TMDB ID: {result.id}</Badge>
                        {result.vote_average > 0 && (
                          <Badge variant="secondary">Rating: {result.vote_average.toFixed(1)}</Badge>
                        )}
                        {(result.release_date || result.first_air_date) && (
                          <span className="text-xs text-muted-foreground">
                            {(result.release_date || result.first_air_date)?.split("-")[0]}
                          </span>
                        )}
                      </div>
                    </div>
                    {linkTmdbMutation.isPending && (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    )}
                  </div>
                ))}
              </div>
            )}
            
            {tmdbSearchResults.length === 0 && !isTmdbSearching && (
              <p className="text-center text-muted-foreground py-8">
                Search for a {tmdbDialogShow?.category === "movie" ? "movie" : "TV show"} to link it
              </p>
            )}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function QuestionsManager({
  selectedShowId,
  setSelectedShowId,
}: {
  selectedShowId: number | null;
  setSelectedShowId: (id: number | null) => void;
}) {
  const { toast } = useToast();
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingQuestion, setEditingQuestion] = useState<Question | null>(null);
  const [formData, setFormData] = useState({
    questionText: "",
    options: ["", "", "", ""],
    correctAnswer: 0,
    starLevel: 1,
    isBossQuestion: false,
    imageUrl: "",
  });

  const { data: shows } = useQuery<Show[]>({
    queryKey: ["/api/shows"],
  });

  const { data: questions, isLoading } = useQuery<Question[]>({
    queryKey: ["/api/admin/shows", selectedShowId, "questions"],
    enabled: !!selectedShowId,
  });

  const createMutation = useMutation({
    mutationFn: (data: any) => apiRequest("POST", "/api/admin/questions", data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/shows", selectedShowId, "questions"] });
      setIsDialogOpen(false);
      resetForm();
      toast({ title: "Question created successfully" });
    },
    onError: () => {
      toast({ title: "Failed to create question", variant: "destructive" });
    },
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, data }: { id: number; data: any }) =>
      apiRequest("PATCH", `/api/admin/questions/${id}`, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/shows", selectedShowId, "questions"] });
      setIsDialogOpen(false);
      setEditingQuestion(null);
      resetForm();
      toast({ title: "Question updated successfully" });
    },
    onError: () => {
      toast({ title: "Failed to update question", variant: "destructive" });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: number) => apiRequest("DELETE", `/api/admin/questions/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/shows", selectedShowId, "questions"] });
      toast({ title: "Question deleted successfully" });
    },
    onError: () => {
      toast({ title: "Failed to delete question", variant: "destructive" });
    },
  });

  const resetForm = () => {
    setFormData({
      questionText: "",
      options: ["", "", "", ""],
      correctAnswer: 0,
      starLevel: 1,
      isBossQuestion: false,
      imageUrl: "",
    });
  };

  const handleEdit = (question: Question) => {
    setEditingQuestion(question);
    setFormData({
      questionText: question.questionText,
      options: question.options as string[],
      correctAnswer: question.correctAnswer,
      starLevel: question.starLevel,
      isBossQuestion: question.isBossQuestion || false,
      imageUrl: question.imageUrl || "",
    });
    setIsDialogOpen(true);
  };

  const handleSubmit = () => {
    const payload = {
      ...formData,
      showId: selectedShowId,
    };
    if (editingQuestion) {
      updateMutation.mutate({ id: editingQuestion.id, data: payload });
    } else {
      createMutation.mutate(payload);
    }
  };

  const updateOption = (index: number, value: string) => {
    const newOptions = [...formData.options];
    newOptions[index] = value;
    setFormData({ ...formData, options: newOptions });
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-4">
        <div className="flex-1 max-w-xs">
          <Select
            value={selectedShowId?.toString() || ""}
            onValueChange={(v) => setSelectedShowId(parseInt(v))}
          >
            <SelectTrigger data-testid="select-show-for-questions">
              <SelectValue placeholder="Select a show" />
            </SelectTrigger>
            <SelectContent>
              {shows?.map((show) => (
                <SelectItem key={show.id} value={show.id.toString()}>
                  {show.title}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        {selectedShowId && (
          <Dialog open={isDialogOpen} onOpenChange={(open) => {
            setIsDialogOpen(open);
            if (!open) {
              setEditingQuestion(null);
              resetForm();
            }
          }}>
            <DialogTrigger asChild>
              <Button data-testid="button-add-question">
                <Plus className="w-4 h-4 mr-2" />
                Add Question
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
              <DialogHeader>
                <DialogTitle>{editingQuestion ? "Edit Question" : "Add New Question"}</DialogTitle>
              </DialogHeader>
              <div className="space-y-4 py-4">
                <div className="space-y-2">
                  <Label>Question Text</Label>
                  <Textarea
                    value={formData.questionText}
                    onChange={(e) => setFormData({ ...formData, questionText: e.target.value })}
                    placeholder="Enter your question"
                    data-testid="input-question-text"
                  />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label>Star Level (1-10)</Label>
                    <Select
                      value={formData.starLevel.toString()}
                      onValueChange={(v) => setFormData({ ...formData, starLevel: parseInt(v) })}
                    >
                      <SelectTrigger data-testid="select-star-level">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {Array.from({ length: 10 }, (_, i) => (
                          <SelectItem key={i + 1} value={(i + 1).toString()}>
                            Level {i + 1}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label>Correct Answer</Label>
                    <Select
                      value={formData.correctAnswer.toString()}
                      onValueChange={(v) => setFormData({ ...formData, correctAnswer: parseInt(v) })}
                    >
                      <SelectTrigger data-testid="select-correct-answer">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {formData.options.map((_, i) => (
                          <SelectItem key={i} value={i.toString()}>
                            Option {i + 1}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>
                <div className="space-y-2">
                  <Label>Answer Options</Label>
                  <div className="grid grid-cols-2 gap-2">
                    {formData.options.map((option, i) => (
                      <div key={i} className="flex items-center gap-2">
                        <Badge
                          variant={formData.correctAnswer === i ? "default" : "outline"}
                          className="w-6 h-6 flex items-center justify-center p-0"
                        >
                          {i + 1}
                        </Badge>
                        <Input
                          value={option}
                          onChange={(e) => updateOption(i, e.target.value)}
                          placeholder={`Option ${i + 1}`}
                          data-testid={`input-option-${i}`}
                        />
                      </div>
                    ))}
                  </div>
                </div>
                <div className="space-y-2">
                  <Label>Image URL (optional)</Label>
                  <Input
                    value={formData.imageUrl}
                    onChange={(e) => setFormData({ ...formData, imageUrl: e.target.value })}
                    placeholder="https://example.com/question-image.jpg"
                    data-testid="input-question-image"
                  />
                  {formData.imageUrl && (
                    <img
                      src={formData.imageUrl}
                      alt="Preview"
                      className="w-full max-h-40 object-cover rounded-md mt-2"
                      onError={(e) => { (e.target as HTMLImageElement).style.display = 'none'; }}
                    />
                  )}
                </div>
                <div className="flex items-center gap-2">
                  <Switch
                    checked={formData.isBossQuestion}
                    onCheckedChange={(v) => setFormData({ ...formData, isBossQuestion: v })}
                    data-testid="switch-boss-question"
                  />
                  <Label>Boss Question</Label>
                </div>
                <div className="flex justify-end gap-2">
                  <Button variant="outline" onClick={() => setIsDialogOpen(false)}>
                    Cancel
                  </Button>
                  <Button
                    onClick={handleSubmit}
                    disabled={
                      !formData.questionText ||
                      formData.options.some((o) => !o) ||
                      createMutation.isPending ||
                      updateMutation.isPending
                    }
                    data-testid="button-save-question"
                  >
                    <Save className="w-4 h-4 mr-2" />
                    {editingQuestion ? "Update" : "Create"}
                  </Button>
                </div>
              </div>
            </DialogContent>
          </Dialog>
        )}
      </div>

      {!selectedShowId ? (
        <Card>
          <CardContent className="p-8 text-center">
            <HelpCircle className="w-12 h-12 text-muted-foreground/50 mx-auto mb-4" />
            <p className="text-muted-foreground">Select a show to manage its questions</p>
          </CardContent>
        </Card>
      ) : isLoading ? (
        <div className="space-y-4">
          {Array.from({ length: 3 }).map((_, i) => (
            <Skeleton key={i} className="h-24 w-full" />
          ))}
        </div>
      ) : (
        <div className="grid gap-4">
          {questions && questions.length > 0 ? (
            questions.map((q) => (
              <Card key={q.id} data-testid={`card-question-${q.id}`}>
                <CardContent className="p-4">
                  <div className="flex items-start justify-between gap-4">
                    {q.imageUrl && (
                      <img
                        src={q.imageUrl}
                        alt=""
                        className="w-20 h-20 object-cover rounded-md shrink-0"
                        data-testid={`img-question-${q.id}`}
                      />
                    )}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-2">
                        <Badge variant="outline">Level {q.starLevel}</Badge>
                        {q.isBossQuestion && (
                          <Badge variant="destructive">Boss</Badge>
                        )}
                        {q.imageUrl && (
                          <Badge variant="secondary">Has Image</Badge>
                        )}
                      </div>
                      <p className="font-medium mb-2">{q.questionText}</p>
                      <div className="grid grid-cols-2 gap-2 text-sm">
                        {(q.options as string[]).map((opt, i) => (
                          <div
                            key={i}
                            className={`p-2 rounded-md ${
                              i === q.correctAnswer
                                ? "bg-green-500/10 text-green-700 dark:text-green-400"
                                : "bg-muted"
                            }`}
                          >
                            {i + 1}. {opt}
                          </div>
                        ))}
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <Button
                        size="icon"
                        variant="ghost"
                        onClick={() => handleEdit(q)}
                        data-testid={`button-edit-question-${q.id}`}
                      >
                        <Pencil className="w-4 h-4" />
                      </Button>
                      <Button
                        size="icon"
                        variant="ghost"
                        onClick={() => deleteMutation.mutate(q.id)}
                        disabled={deleteMutation.isPending}
                        data-testid={`button-delete-question-${q.id}`}
                      >
                        <Trash2 className="w-4 h-4 text-destructive" />
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))
          ) : (
            <Card>
              <CardContent className="p-8 text-center">
                <HelpCircle className="w-12 h-12 text-muted-foreground/50 mx-auto mb-4" />
                <p className="text-muted-foreground">No questions yet. Add some!</p>
              </CardContent>
            </Card>
          )}
        </div>
      )}
    </div>
  );
}

function UsersManager({ currentUserId }: { currentUserId: string }) {
  const { toast } = useToast();

  const { data: users, isLoading } = useQuery<User[]>({
    queryKey: ["/api/admin/users"],
  });

  const updateAdminMutation = useMutation({
    mutationFn: ({ userId, isAdmin }: { userId: string; isAdmin: boolean }) =>
      apiRequest("PATCH", `/api/admin/users/${userId}/admin`, { isAdmin }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/users"] });
      toast({ title: "User updated successfully" });
    },
    onError: () => {
      toast({ title: "Failed to update user", variant: "destructive" });
    },
  });

  if (isLoading) {
    return (
      <div className="space-y-4">
        {Array.from({ length: 5 }).map((_, i) => (
          <Skeleton key={i} className="h-16 w-full" />
        ))}
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <h2 className="font-display font-semibold text-lg">All Users ({users?.length || 0})</h2>
      <div className="grid gap-4">
        {users?.map((u) => (
          <Card key={u.id} data-testid={`card-user-${u.id}`}>
            <CardContent className="p-4 flex items-center justify-between gap-4">
              <div className="flex items-center gap-4 flex-1 min-w-0">
                {u.profileImageUrl ? (
                  <img
                    src={u.profileImageUrl}
                    alt={u.firstName || "User"}
                    className="w-10 h-10 rounded-full object-cover"
                  />
                ) : (
                  <div className="w-10 h-10 rounded-full bg-primary flex items-center justify-center text-primary-foreground font-bold">
                    {(u.firstName || u.email || "U").charAt(0).toUpperCase()}
                  </div>
                )}
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="font-medium truncate">
                      {u.firstName || u.email || "Anonymous"}
                    </span>
                    {u.isAdmin && (
                      <Badge variant="default" className="gap-1">
                        <ShieldCheck className="w-3 h-3" />
                        Admin
                      </Badge>
                    )}
                    {u.id === currentUserId && (
                      <Badge variant="outline">You</Badge>
                    )}
                  </div>
                  <p className="text-sm text-muted-foreground truncate">
                    {u.email} | {u.totalStars || 0} stars
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <Switch
                  checked={u.isAdmin || false}
                  onCheckedChange={(isAdmin) =>
                    updateAdminMutation.mutate({ userId: u.id, isAdmin })
                  }
                  disabled={u.id === currentUserId || updateAdminMutation.isPending}
                  data-testid={`switch-admin-${u.id}`}
                />
                <span className="text-sm text-muted-foreground">Admin</span>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}

function BadgesManager() {
  const { toast } = useToast();
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingBadge, setEditingBadge] = useState<BadgeType | null>(null);
  const [formData, setFormData] = useState({
    name: "",
    description: "",
    iconName: "award",
    rarity: "bronze",
    title: "",
  });

  const { data: badges, isLoading } = useQuery<BadgeType[]>({
    queryKey: ["/api/badges"],
  });

  const createMutation = useMutation({
    mutationFn: (data: typeof formData) => apiRequest("POST", "/api/admin/badges", data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/badges"] });
      setIsDialogOpen(false);
      resetForm();
      toast({ title: "Badge created successfully" });
    },
    onError: () => {
      toast({ title: "Failed to create badge", variant: "destructive" });
    },
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, data }: { id: number; data: typeof formData }) =>
      apiRequest("PATCH", `/api/admin/badges/${id}`, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/badges"] });
      setIsDialogOpen(false);
      setEditingBadge(null);
      resetForm();
      toast({ title: "Badge updated successfully" });
    },
    onError: () => {
      toast({ title: "Failed to update badge", variant: "destructive" });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: number) => apiRequest("DELETE", `/api/admin/badges/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/badges"] });
      toast({ title: "Badge deleted successfully" });
    },
    onError: () => {
      toast({ title: "Failed to delete badge", variant: "destructive" });
    },
  });

  const resetForm = () => {
    setFormData({ name: "", description: "", iconName: "award", rarity: "bronze", title: "" });
  };

  const handleEdit = (badge: BadgeType) => {
    setEditingBadge(badge);
    setFormData({
      name: badge.name,
      description: badge.description || "",
      iconName: badge.iconName,
      rarity: badge.rarity || "bronze",
      title: badge.title || "",
    });
    setIsDialogOpen(true);
  };

  const handleSubmit = () => {
    if (editingBadge) {
      updateMutation.mutate({ id: editingBadge.id, data: formData });
    } else {
      createMutation.mutate(formData);
    }
  };

  if (isLoading) {
    return (
      <div className="space-y-4">
        {Array.from({ length: 3 }).map((_, i) => (
          <Skeleton key={i} className="h-24 w-full" />
        ))}
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center">
        <h2 className="font-display font-semibold text-lg">All Badges ({badges?.length || 0})</h2>
        <Dialog open={isDialogOpen} onOpenChange={(open) => {
          setIsDialogOpen(open);
          if (!open) {
            setEditingBadge(null);
            resetForm();
          }
        }}>
          <DialogTrigger asChild>
            <Button data-testid="button-add-badge">
              <Plus className="w-4 h-4 mr-2" />
              Add Badge
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>{editingBadge ? "Edit Badge" : "Add New Badge"}</DialogTitle>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <div className="space-y-2">
                <Label>Name</Label>
                <Input
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  placeholder="Badge name"
                  data-testid="input-badge-name"
                />
              </div>
              <div className="space-y-2">
                <Label>Description</Label>
                <Textarea
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  placeholder="Badge description"
                  data-testid="input-badge-description"
                />
              </div>
              <div className="space-y-2">
                <Label>Icon Name</Label>
                <Input
                  value={formData.iconName}
                  onChange={(e) => setFormData({ ...formData, iconName: e.target.value })}
                  placeholder="lucide icon name (e.g., award, star, trophy)"
                  data-testid="input-badge-icon"
                />
              </div>
              <div className="space-y-2">
                <Label>Rarity</Label>
                <Select
                  value={formData.rarity}
                  onValueChange={(v) => setFormData({ ...formData, rarity: v })}
                >
                  <SelectTrigger data-testid="select-badge-rarity">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="bronze">Bronze</SelectItem>
                    <SelectItem value="silver">Silver</SelectItem>
                    <SelectItem value="gold">Gold</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Title (optional)</Label>
                <Input
                  value={formData.title}
                  onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                  placeholder="Special title granted by this badge"
                  data-testid="input-badge-title"
                />
                <p className="text-xs text-muted-foreground">
                  Users display their highest-tier badge title on their profile
                </p>
              </div>
              <div className="flex justify-end gap-2">
                <Button variant="outline" onClick={() => setIsDialogOpen(false)}>
                  Cancel
                </Button>
                <Button
                  onClick={handleSubmit}
                  disabled={!formData.name || createMutation.isPending || updateMutation.isPending}
                  data-testid="button-save-badge"
                >
                  <Save className="w-4 h-4 mr-2" />
                  {editingBadge ? "Update" : "Create"}
                </Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      <div className="grid gap-4">
        {badges?.map((badge) => (
          <Card key={badge.id} data-testid={`card-badge-${badge.id}`}>
            <CardContent className="p-4 flex items-center justify-between gap-4">
              <div className="flex items-center gap-4 flex-1 min-w-0">
                <div className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center">
                  <Award className="w-6 h-6 text-primary" />
                </div>
                <div className="min-w-0">
                  <h3 className="font-semibold truncate">{badge.name}</h3>
                  <div className="flex items-center gap-2 flex-wrap mt-1">
                    <Badge
                      variant="secondary"
                      className={`capitalize ${
                        badge.rarity === "gold"
                          ? "bg-amber-500/20 text-amber-600"
                          : badge.rarity === "silver"
                          ? "bg-slate-300/30 text-slate-600"
                          : "bg-orange-700/20 text-orange-700"
                      }`}
                    >
                      {badge.rarity}
                    </Badge>
                    {badge.title && (
                      <Badge variant="outline" className="text-amber-600 dark:text-amber-400">
                        Title: {badge.title}
                      </Badge>
                    )}
                  </div>
                  {badge.description && (
                    <p className="text-sm text-muted-foreground mt-1 truncate">
                      {badge.description}
                    </p>
                  )}
                </div>
              </div>
              <div className="flex items-center gap-2">
                <Button
                  size="icon"
                  variant="ghost"
                  onClick={() => handleEdit(badge)}
                  data-testid={`button-edit-badge-${badge.id}`}
                >
                  <Pencil className="w-4 h-4" />
                </Button>
                <Button
                  size="icon"
                  variant="ghost"
                  onClick={() => deleteMutation.mutate(badge.id)}
                  disabled={deleteMutation.isPending}
                  data-testid={`button-delete-badge-${badge.id}`}
                >
                  <Trash2 className="w-4 h-4 text-destructive" />
                </Button>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
