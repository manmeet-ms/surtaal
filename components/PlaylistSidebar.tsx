"use client";

import React, { useState } from "react";
import { useSpotify, LIKED_SONGS_ID } from "@/lib/contexts/SpotifyContext";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Music2, Heart, Search, RefreshCw } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";

interface PlaylistSidebarProps {
  selectedPlaylistId: string;
  onSelectPlaylist: (id: string) => void;
}

export function PlaylistSidebar({ selectedPlaylistId, onSelectPlaylist }: PlaylistSidebarProps) {
  const { playlists, refreshPlaylists } = useSpotify();
  const [search, setSearch] = useState("");
  const [isRefreshing, setIsRefreshing] = useState(false);

  const filteredPlaylists = playlists.filter(p => 
    p.name.toLowerCase().includes(search.toLowerCase())
  );

  const handleRefresh = async () => {
    setIsRefreshing(true);
    await refreshPlaylists();
    setIsRefreshing(false);
  };

  return (
    <aside className="w-64 border-r border-zinc-800 flex flex-col bg-black">
      <div className="p-4 space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="font-semibold text-zinc-400 text-xs uppercase tracking-wider">Playlists</h3>
          <Button 
            variant="ghost" 
            size="icon" 
            className="h-6 w-6 text-zinc-400 hover:text-white"
            onClick={handleRefresh}
            disabled={isRefreshing}
          >
            <RefreshCw size={14} className={cn(isRefreshing && "animate-spin")} />
          </Button>
        </div>
        
        <div className="relative">
          <Search className="absolute left-2 top-2.5 h-4 w-4 text-zinc-500" />
          <Input
            placeholder="Search playlists..."
            className="pl-8 bg-zinc-900 border-none h-9 text-sm focus-visible:ring-1 focus-visible:ring-zinc-700"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
      </div>

      <ScrollArea className="flex-1 h-screen">
        <div className="px-2 pb-4 space-y-1">
          {filteredPlaylists.map((playlist) => {
            const isActive = playlist.id === selectedPlaylistId;
            const isLikedSongs = playlist.id === LIKED_SONGS_ID;

            return (
              <button
                key={playlist.id}
                onClick={() => onSelectPlaylist(playlist.id)}
                className={cn(
                  "w-full flex items-center gap-3 px-3 py-2 rounded-md transition-all text-sm group text-left",
                  isActive 
                    ? "bg-zinc-800 text-white" 
                    : "text-zinc-400 hover:text-white hover:bg-zinc-900"
                )}
              >
                <div className={cn(
                  "shrink-0 w-8 h-8 rounded flex items-center justify-center",
                  isLikedSongs ? "bg-linear-to-br from-indigo-700 to-purple-400" : "bg-zinc-800"
                )}>
                  {isLikedSongs ? (
                    <Heart size={16} fill="white" className="text-white" />
                  ) : (
                    <Music2 size={16} className="text-zinc-500" />
                  )}
                </div>
                <div className="flex-1 overflow-hidden">
                  <p className="truncate font-medium">{playlist.name}</p>
                  <p className="text-[11px] text-zinc-500 truncate">
                    {playlist.tracks?.total ?? 0} tracks {playlist.id !== LIKED_SONGS_ID && `• By ${playlist.owner?.display_name ?? 'Unknown'}`}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      </ScrollArea>
    </aside>
  );
}
