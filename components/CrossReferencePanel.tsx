"use client";
import React, { useState } from "react";
import { useSpotify, LIKED_SONGS_ID } from "@/lib/contexts/SpotifyContext";
import { Track } from "@spotify/web-api-ts-sdk";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Button } from "@/components/ui/button";
import { Plus, Minus, Info, Loader2 } from "lucide-react";
import { toast } from "sonner";
interface CrossReferencePanelProps {
  activeTrack: Track | null;
}
export function CrossReferencePanel({ activeTrack }: CrossReferencePanelProps) {
  const { sdk, playlists, trackIndex, isIndexing, updateTrackIndex } = useSpotify();
  const [isProcessing, setIsProcessing] = useState<string | null>(null);
  if (!activeTrack) {
    return (
      <aside className="w-80 border-l border-zinc-800 flex flex-col bg-black p-6 items-center justify-center text-center">
        <div className="mb-4 p-4 bg-zinc-900 rounded-full text-zinc-600">
          <Info size={32} />
        </div>
        <h3 className="text-lg font-medium text-white mb-2">No Track Selected</h3>
        <p className="text-sm text-zinc-500">
          Select a track from the list to see which playlists it already belongs to.
        </p>
      </aside>
    );
  }
  const inPlaylistsIds = trackIndex.get(activeTrack.uri) || new Set();
  
  const inPlaylists = playlists.filter(p => inPlaylistsIds.has(p.id));
  const notInPlaylists = playlists.filter(p => !inPlaylistsIds.has(p.id));
  const handleAdd = async (playlistId: string) => {
    if (!sdk) return;
    setIsProcessing(playlistId);
    try {
      if (playlistId === LIKED_SONGS_ID) {
        await sdk.currentUser.tracks.saveTracks([activeTrack.id]);
      } else {
        await sdk.playlists.addItemsToPlaylist(playlistId, [activeTrack.uri]);
      }
      // Update index optimistically
      updateTrackIndex([activeTrack.uri], playlistId, 'add');
      toast.success(`Added "${activeTrack.name}" to playlist`);
       
    } catch (error) {
      console.error("Failed to add track:", error);
      toast.error("Failed to add track to playlist");
    } finally {
      setIsProcessing(null);
    }
  };
  const handleRemove = async (playlistId: string) => {
    console.log(activeTrack);
    
    if (!sdk) return;
    setIsProcessing(playlistId);
    try {
      if (playlistId === LIKED_SONGS_ID) {
        // Use raw fetch for removing saved tracks to ensure body is sent correctly
        // SDK removeSavedTracks seems to have issues with DELETE body
        const token = await sdk.getAccessToken();
        if (!token) throw new Error("No access token");
        
        const response = await fetch("https://api.spotify.com/v1/me/tracks", {
          method: "DELETE",
          headers: {
            "Authorization": `Bearer ${token.access_token}`,
            "Content-Type": "application/json"
          },
          body: JSON.stringify({ ids: [activeTrack.id] })
        });
        
        if (!response.ok) {
          throw new Error(`Failed to remove from Liked Songs: ${response.status} ${response.statusText}`);
        }
      } else {
        await sdk.playlists.removeItemsFromPlaylist(playlistId, {
          tracks: [{ uri: activeTrack.uri }]
        });
      }
      // Update index optimistically
      updateTrackIndex([activeTrack.uri], playlistId, 'remove');
      toast.success(`Removed "${activeTrack.name}" from playlist`);
      
    } catch (error) {
      console.error("Failed to remove track:", activeTrack.id, error);
      toast.error(`Failed to remove track from playlist ${error}`);
    } finally {
      setIsProcessing(null);
    }
  };
  return (
    <aside className="w-80 border-l border-zinc-800 flex flex-col bg-black">
      <div className="p-4 border-b border-zinc-800">
        <h3 className="font-semibold text-white mb-1 truncate">{activeTrack.name}</h3>
        <p className="text-xs text-zinc-500 truncate">{activeTrack.artists.map(a => a.name).join(", ")}</p>
        {isIndexing && (
          <div className="mt-2 flex items-center gap-2 text-[10px] text-yellow-500/80">
            <Loader2 size={10} className="animate-spin" />
            Indexing playlists...
          </div>
        )}
      </div>
      <ScrollArea className="flex-1 h-screen">
        <div className="p-4 space-y-6">
          {/* Also In Section */}
          <div>
            <h4 className="text-[10px] font-bold uppercase tracking-widest text-zinc-500 mb-3">Also In Playlists</h4>
            <div className="space-y-1">
              {inPlaylists.length === 0 ? (
                <p className="text-xs text-zinc-600 italic px-2">Not found in any other playlists.</p>
              ) : (
                inPlaylists.map(playlist => (
                  <div key={playlist.id} className="flex items-center justify-between group px-2 py-1.5 rounded hover:bg-zinc-900 transition-colors">
                    <span className="text-xs text-zinc-300 truncate pr-4">{playlist.name}</span>
                    <Button 
                      variant="ghost" 
                      size="icon" 
                      className="h-7 w-7 text-zinc-500 hover:text-red-500 hover:bg-red-500/10 shrink-0"
                      onClick={() => handleRemove(playlist.id)}
                      disabled={isProcessing === playlist.id}
                    >
                      {isProcessing === playlist.id ? <Loader2 size={14} className="animate-spin" /> : <Minus size={14} />}
                    </Button>
                  </div>
                ))
              )}
            </div>
          </div>
          {/* Not In Section */}
          <div>
            <h4 className="text-[10px] font-bold uppercase tracking-widest text-zinc-500 mb-3">Add to Playlists</h4>
            <div className="space-y-1">
              {notInPlaylists.map(playlist => (
                <div key={playlist.id} className="flex items-center justify-between group px-2 py-1.5 rounded hover:bg-zinc-900 transition-colors">
                  <span className="text-xs text-zinc-400 truncate pr-4">{playlist.name}</span>
                  <Button 
                    variant="ghost" 
                    size="icon" 
                    className="h-7 w-7 text-zinc-500 hover:text-green-500 hover:bg-green-500/10 shrink-0"
                    onClick={() => handleAdd(playlist.id)}
                    disabled={isProcessing === playlist.id}
                  >
                    {isProcessing === playlist.id ? <Loader2 size={14} className="animate-spin" /> : <Plus size={14} />}
                  </Button>
                </div>
              ))}
            </div>
          </div>
        </div>
      </ScrollArea>
    </aside>
  );
}
