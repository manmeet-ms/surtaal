"use client";
import React, { createContext, useContext, useEffect, useState, useCallback } from "react";
import { SpotifyApi, UserProfile, SimplifiedPlaylist } from "@spotify/web-api-ts-sdk";
import { getSpotifySDK } from "@/lib/spotify";
interface SpotifyContextType {
  sdk: SpotifyApi | null;
  user: UserProfile | null;
  playlists: (SimplifiedPlaylist | { id: string; name: string; owner: { id: string; display_name: string }; tracks: { total: number } })[];
  isAuthenticated: boolean;
  isLoading: boolean;
  login: () => Promise<void>;
  logout: () => void;
  refreshPlaylists: () => Promise<void>;
  trackIndex: Map<string, Set<string>>;
  isIndexing: boolean;
  // Optimistic update functions
  updateTrackIndex: (trackUris: string[], playlistId: string, action: 'add' | 'remove') => void;
  getPlaylistNamesForTrack: (trackUri: string) => string[];
}
const SpotifyContext = createContext<SpotifyContextType | undefined>(undefined);
export const LIKED_SONGS_ID = "liked-songs";
export function SpotifyProvider({ children }: { children: React.ReactNode }) {
  const [sdk, setSdk] = useState<SpotifyApi | null>(null);
  const [user, setUser] = useState<UserProfile | null>(null);
  const [playlists, setPlaylists] = useState<(SimplifiedPlaylist | { id: string; name: string; owner: { id: string; display_name: string }; tracks: { total: number } })[]>([]);
  const [trackIndex, setTrackIndex] = useState<Map<string, Set<string>>>(new Map());
  const [isIndexing, setIsIndexing] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const indexPlaylists = useCallback(async (client: SpotifyApi, allPlaylists: any[]) => {
    setIsIndexing(true);
    const newIndex = new Map<string, Set<string>>();
    try {
      for (const playlist of allPlaylists) {
        let offset = 0;
        const limit = 50;
        let total = 1;
        while (offset < total) {
          let items: any[] = [];
          if (playlist.id === LIKED_SONGS_ID) {
            const res = await client.currentUser.tracks.savedTracks(limit, offset);
            items = res.items;
            total = res.total;
          } else {
            const res = await client.playlists.getPlaylistItems(playlist.id, undefined, undefined, limit, offset);
            items = res.items;
            total = res.total;
          }
          for (const item of items) {
            const track = item.track;
            if (!track?.uri) continue;
            
            if (!newIndex.has(track.uri)) {
              newIndex.set(track.uri, new Set());
            }
            newIndex.get(track.uri)!.add(playlist.id);
          }
          offset += limit;
          
          // Small delay to avoid hitting rate limits too hard during background indexing
          await new Promise(resolve => setTimeout(resolve, 50));
        }
      }
      setTrackIndex(newIndex);
    } catch (error) {
      console.error("Indexing failed:", error);
    } finally {
      setIsIndexing(false);
    }
  }, []);
  const fetchPlaylists = useCallback(async (client: SpotifyApi) => {
    try {
      let allPlaylists: SimplifiedPlaylist[] = [];
      let offset = 0;
      const limit = 50;
      let total = 1;
      while (offset < total) {
        const res = await client.currentUser.playlists.playlists(limit, offset);
        allPlaylists = [...allPlaylists, ...res.items];
        total = res.total;
        offset += limit;
      }
      const likedSongsResponse = await client.currentUser.tracks.savedTracks(1, 0);
      const likedSongsPseudo = {
        id: LIKED_SONGS_ID,
        name: "Liked Songs",
        owner: { id: "me", display_name: "Me" },
        tracks: { total: likedSongsResponse.total },
        images: []
      };
      const finalPlaylists = [likedSongsPseudo, ...allPlaylists];
      setPlaylists(finalPlaylists);
      
      // Start background indexing
      indexPlaylists(client, finalPlaylists);
    } catch (error) {
      console.error("Failed to fetch playlists:", error);
    }
  }, [indexPlaylists]);
  useEffect(() => {
    async function init() {
      try {
        const spotifySdk = getSpotifySDK();
        const { authenticated } = await spotifySdk.authenticate();
        
        if (authenticated) {
          setSdk(spotifySdk);
          const profile = await spotifySdk.currentUser.profile();
          setUser(profile);
          await fetchPlaylists(spotifySdk);
        }
      } catch (error) {
        console.error("Spotify SDK Initialization Error:", error);
      } finally {
        setIsLoading(false);
      }
    }
    init();
  }, [fetchPlaylists]);
  const login = async () => {
    try {
      const spotifySdk = getSpotifySDK();
      await spotifySdk.authenticate();
    } catch (error) {
      console.error("Login failed:", error);
    }
  };
  const logout = () => {
    if (sdk) {
      sdk.logOut();
      setSdk(null);
      setUser(null);
      setPlaylists([]);
      setTrackIndex(new Map());
    }
  };
  const refreshPlaylists = async () => {
    if (sdk) {
      await fetchPlaylists(sdk);
    }
  };
  // Optimistic update function - updates trackIndex locally without refetching
  const updateTrackIndex = useCallback((trackUris: string[], playlistId: string, action: 'add' | 'remove') => {
    setTrackIndex(prevIndex => {
      const newIndex = new Map(prevIndex);
      for (const uri of trackUris) {
        if (action === 'add') {
          if (!newIndex.has(uri)) {
            newIndex.set(uri, new Set());
          }
          newIndex.get(uri)!.add(playlistId);
        } else {
          const playlistSet = newIndex.get(uri);
          if (playlistSet) {
            playlistSet.delete(playlistId);
            if (playlistSet.size === 0) {
              newIndex.delete(uri);
            }
          }
        }
      }
      return newIndex;
    });
  }, []);
  // Helper to get playlist names for a track
  const getPlaylistNamesForTrack = useCallback((trackUri: string): string[] => {
    const playlistIds = trackIndex.get(trackUri);
    if (!playlistIds) return [];
    return playlists
      .filter(p => playlistIds.has(p.id))
      .map(p => p.name);
  }, [trackIndex, playlists]);
  return (
    <SpotifyContext.Provider
      value={{
        sdk,
        user,
        playlists,
        isAuthenticated: !!sdk && !!user,
        isLoading,
        login,
        logout,
        refreshPlaylists,
        trackIndex,
        isIndexing,
        updateTrackIndex,
        getPlaylistNamesForTrack,
      }}
    >
      {children}
    </SpotifyContext.Provider>
  );
}
export function useSpotify() {
  const context = useContext(SpotifyContext);
  if (context === undefined) {
    throw new Error("useSpotify must be used within a SpotifyProvider");
  }
  return context;
}