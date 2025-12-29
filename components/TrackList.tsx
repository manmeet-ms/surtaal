"use client";

import React, { useEffect, useState, useCallback, useRef } from "react";
import { useSpotify, LIKED_SONGS_ID } from "@/lib/contexts/SpotifyContext";
import { Track, PlaylistedTrack } from "@spotify/web-api-ts-sdk";
import { Checkbox } from "@/components/ui/checkbox";
import { 
  Table, 
  TableBody, 
  TableCell, 
  TableHead, 
  TableHeader, 
  TableRow 
} from "@/components/ui/table";
import { ScrollArea } from "@/components/ui/scroll-area";
import { cn } from "@/lib/utils";
import Image from "next/image";
import { Loader2 } from "lucide-react";

interface TrackListProps {
  playlistId: string;
  activeTrack: Track | null;
  setActiveTrack: (track: Track | null) => void;
  selectedTrackUris: Set<string>;
  setSelectedTrackUris: React.Dispatch<React.SetStateAction<Set<string>>>;
}

export function TrackList({ 
  playlistId, 
  activeTrack, 
  setActiveTrack, 
  selectedTrackUris, 
  setSelectedTrackUris 
}: TrackListProps) {
  const { sdk, getPlaylistNamesForTrack } = useSpotify();
  const [tracks, setTracks] = useState<Track[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const lastSelectedIndexRef = useRef<number | null>(null);

  const fetchTracks = useCallback(async () => {
    if (!sdk || !playlistId) return;

    setIsLoading(true);
    setTracks([]);
    try {
      let allTracks: Track[] = [];
      let offset = 0;
      let total = 1;

      if (playlistId === LIKED_SONGS_ID) {
        while (offset < total) {
          const res = await sdk.currentUser.tracks.savedTracks(50, offset);
          allTracks = [...allTracks, ...res.items.map(item => item.track)];
          total = res.total;
          offset += 50;
        }
      } else {
        while (offset < total) {
          const res = await sdk.playlists.getPlaylistItems(playlistId, undefined, undefined, 50, offset);
          allTracks = [...allTracks, ...res.items.map(item => (item as PlaylistedTrack).track as Track)];
          total = res.total;
          offset += 50;
        }
      }
      setTracks(allTracks);
    } catch (error) {
      console.error("Failed to fetch tracks:", error);
    } finally {
      setIsLoading(false);
    }
  }, [sdk, playlistId]);

  useEffect(() => {
    fetchTracks();
    setSelectedTrackUris(new Set());
    setActiveTrack(null);
  }, [fetchTracks, setSelectedTrackUris, setActiveTrack]);

  const handleSelectTrack = (track: Track, index: number, isShiftKey: boolean) => {
    const uri = track.uri;
    const newSelected = new Set(selectedTrackUris);

    if (isShiftKey && lastSelectedIndexRef.current !== null) {
      const start = Math.min(lastSelectedIndexRef.current, index);
      const end = Math.max(lastSelectedIndexRef.current, index);
      
      const rangeUris = tracks.slice(start, end + 1).map(t => t.uri);
      
      // If the clicked track is being selected, select the range. If being deselected, deselect the range.
      const isSelecting = !selectedTrackUris.has(uri);
      rangeUris.forEach(rangeUri => {
        if (isSelecting) newSelected.add(rangeUri);
        else newSelected.delete(rangeUri);
      });
    } else {
      if (newSelected.has(uri)) {
        newSelected.delete(uri);
      } else {
        newSelected.add(uri);
      }
    }

    setSelectedTrackUris(newSelected);
    lastSelectedIndexRef.current = index;
  };

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (tracks.length === 0) return;
      if (e.target instanceof HTMLInputElement) return; // Ignore if typing in search

      const currentIndex = activeTrack ? tracks.findIndex(t => t.id === activeTrack.id) : -1;

      if (e.key === "ArrowDown") {
        e.preventDefault();
        const nextIndex = (currentIndex + 1) % tracks.length;
        setActiveTrack(tracks[nextIndex]);
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        const prevIndex = (currentIndex - 1 + tracks.length) % tracks.length;
        setActiveTrack(tracks[prevIndex]);
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [tracks, activeTrack, setActiveTrack]);

  const handleSelectAll = (checked: boolean) => {
    if (checked) {
      setSelectedTrackUris(new Set(tracks.map(t => t.uri)));
    } else {
      setSelectedTrackUris(new Set());
    }
  };
const {isIndexing} = useSpotify()
  if (isLoading) {
    return (
      <div className="flex-1 flex items-center justify-center">
        <div className="flex flex-col items-center gap-2">
          <div className="w-8 h-8 border-2 border-green-500 border-t-transparent rounded-full animate-spin"></div>
          <p className="text-zinc-500 text-sm">Loading tracks...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex-1 flex flex-col overflow-hidden">
      <div className="border-b border-zinc-800 bg-[#121212]/50 backdrop-blur-sm sticky top-0 z-10">
        <Table>
          <TableHeader>
            <TableRow className="hover:bg-transparent border-none">
              <TableHead className="w-12 text-center">
                <Checkbox 
                  checked={selectedTrackUris.size === tracks.length && tracks.length > 0}
                  onCheckedChange={handleSelectAll}
                />
              </TableHead>
              <TableHead className="w-12">#</TableHead>
              <TableHead className="w-1/2" >Title</TableHead>
              {/* <TableHead>Playlists</TableHead> */}
              <TableHead className="w-1/2 text-left" >Album</TableHead>
              <TableHead className="w-24 text-right">Duration</TableHead>
            </TableRow>
          </TableHeader>
        </Table>
      </div>

      <ScrollArea className="flex-1 h-screen">
        <Table>
          <TableBody>
            {tracks.map((track, index) => {
              const isActive = activeTrack?.id === track.id;
              const isSelected = selectedTrackUris.has(track.uri);
              
              const durationMin = Math.floor(track.duration_ms / 60000);
              const durationSec = Math.floor((track.duration_ms % 60000) / 1000).toString().padStart(2, '0');

              return (
                <TableRow 
                  key={`${track.id}-${index}`}
                  className={cn(
                    "group transition-colors h-14 border-none",
                    isActive ? "bg-zinc-800/80" : "hover:bg-zinc-800/40",
                    isSelected && !isActive && "bg-zinc-800/20"
                  )}
                  onClick={(e) => {
                    // Only active track selection if NOT clicking checkbox
                    if ((e.target as HTMLElement).closest('[role="checkbox"]')) return;
                    setActiveTrack(track);
                  }}
                >
                  <TableCell className="w-12 text-center">
                    <Checkbox   className='rounded-full'
                    //  checkbox size
                      checked={isSelected}
                      onCheckedChange={() => handleSelectTrack(track, index, false)}
                      onClick={(e) => {
                        const mouseEvent = e.nativeEvent as MouseEvent;
                        if (mouseEvent.shiftKey) {
                          e.preventDefault();
                          handleSelectTrack(track, index, true);
                        }
                      }}
                    />
                  </TableCell>
                  <TableCell className="w-12 text-zinc-500 font-mono text-xs">{index + 1}</TableCell>
                  <TableCell className="w-1/2">
                    <div className="flex items-center gap-3">
                      {track.album.images[0] && (
                        <div className="relative w-10 h-10 rounded overflow-hidden shrink-0">
                          <Image 
                            src={track.album.images[0].url} 
                            alt={track.name} 
                            fill 
                            className="object-cover"
                          />
                        </div>
                      )}
                      <div className="flex flex-col overflow-hidden">
                        <span className={cn(
                          "truncate font-medium",
                          isActive ? "text-green-500" : "text-white"
                        )}>
                          {track.name}
                        </span>
                        <span className="truncate text-xs text-zinc-400 group-hover:text-zinc-300">
                          {track.artists.map(a => a.name).join(", ")}
                        </span>
                        {/* Playlist badges */}
                        
                        {isIndexing ?  <div className="mt-2 flex items-center gap-2 text-[10px] text-zinc-400">
            <Loader2 size={10} className="animate-spin" />
            Getting playlists info...
          </div> :(() => {
                          const playlistNames = getPlaylistNamesForTrack(track.uri);
                          if (playlistNames.length === 0) return null;
                          return (
                            <div className="flex flex-wrap gap-1 mt-1">
                              {playlistNames.slice(0, 3).map((name, i) => (
                                <span 
                                  key={i} 
                                  className="text-[9px] bg-zinc-800 text-zinc-400 rounded px-1.5 py-0.5 "
                                  title={name}
                                >
                                  {name}
                                </span>
                              ))}
                              {playlistNames.length > 3 && (
                                <span className="text-[9px] text-zinc-500">+{playlistNames.length - 3}</span>
                              )}
                            </div>
                          );
                        })()}
                      </div>
                    </div>
                  </TableCell>
                  {/* <TableCell className="text-left" >
                     {(() => {
                          const playlistNames = getPlaylistNamesForTrack(track.uri);
                          if (playlistNames.length === 0) return null;
                          return (
                            <div className="flex flex-wrap gap-1 mt-1">
                              {playlistNames.slice(0, 3).map((name, i) => (
                                <span 
                                  key={i} 
                                  className="text-[9px] bg-zinc-800 text-zinc-400 rounded px-1.5 py-0.5 truncate max-w-[80px]"
                                  title={name}
                                >
                                  {name}
                                </span>
                              ))}
                              {playlistNames.length > 3 && (
                                <span className="text-[9px] text-zinc-500">+{playlistNames.length - 3}</span>
                              )}
                            </div>
                          );
                        })()}
                  </TableCell> */}
                  <TableCell className="w-1/2 text-left text-zinc-400 text-sm truncate max-w-[200px]">
                    {track.album.name}
                  </TableCell>
                  <TableCell className="w-24 text-right text-zinc-400 text-xs font-mono">
                    {durationMin}:{durationSec}
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </ScrollArea>
    </div>
  );
}
