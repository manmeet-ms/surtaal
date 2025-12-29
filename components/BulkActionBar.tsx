"use client";
import React, { useState } from "react";
import { useSpotify, LIKED_SONGS_ID } from "@/lib/contexts/SpotifyContext";
import { Button } from "@/components/ui/button";
import { 
  Select, 
  SelectContent, 
  SelectItem, 
  SelectTrigger, 
  SelectValue 
} from "@/components/ui/select";
import { Copy, MoveHorizontal, Trash2, Loader2, X } from "lucide-react";
import { toast } from "sonner";
import { 
  AlertDialog, 
  AlertDialogAction, 
  AlertDialogCancel, 
  AlertDialogContent, 
  AlertDialogDescription, 
  AlertDialogFooter, 
  AlertDialogHeader, 
  AlertDialogTitle, 
  AlertDialogTrigger 
} from "@/components/ui/alert-dialog";
interface BulkActionBarProps {
  selectedTrackUris: Set<string>;
  setSelectedTrackUris: React.Dispatch<React.SetStateAction<Set<string>>>;
  sourcePlaylistId: string;
}
export function BulkActionBar({ 
  selectedTrackUris, 
  setSelectedTrackUris,
  sourcePlaylistId 
}: BulkActionBarProps) {
  const { sdk, playlists, updateTrackIndex } = useSpotify();
  const [targetPlaylistId, setTargetPlaylistId] = useState<string>("");
  const [isProcessing, setIsProcessing] = useState(false);
  const selectedCount = selectedTrackUris.size;
  if (selectedCount === 0) return null;
  const uris = Array.from(selectedTrackUris);
  
  // Helper to extract track ID from URI (spotify:track:id)
  const getTrackIdFromUri = (uri: string) => {
    const parts = uri.split(':');
    return parts.length === 3 ? parts[2] : '';
  };
  
  const chunkArray = <T,>(array: T[], size: number): T[][] => {
    const chunked: T[][] = [];
    for (let i = 0; i < array.length; i += size) {
      chunked.push(array.slice(i, i + size));
    }
    return chunked;
  };
  const handleCopy = async () => {
    if (!sdk || !targetPlaylistId) return;
    setIsProcessing(true);
    try {
      // Liked tracks API accepts max 50 IDs, playlist API accepts max 100 URIs
      const chunks = chunkArray(uris, targetPlaylistId === LIKED_SONGS_ID ? 50 : 100);
      for (const chunk of chunks) {
        if (targetPlaylistId === LIKED_SONGS_ID) {
          const ids = chunk.map(getTrackIdFromUri).filter(id => id !== '');
          await sdk.currentUser.tracks.saveTracks(ids);
        } else {
          await sdk.playlists.addItemsToPlaylist(targetPlaylistId, chunk);
        }
      }
      // Update index optimistically - no refetch needed
      updateTrackIndex(uris, targetPlaylistId, 'add');
      toast.success(`Copied ${selectedCount} tracks to ${playlists.find(p => p.id === targetPlaylistId)?.name}`);
      
      setSelectedTrackUris(new Set());
    } catch (error) {
      console.error("Bulk Copy failed:", error);
      toast.error("Failed to copy tracks");
    } finally {
      setIsProcessing(false);
    }
  };
  const handleRemove = async () => {
    if (!sdk) return;
    setIsProcessing(true);
    try {
      // Liked tracks API accepts max 50 IDs, playlist API accepts max 100 URIs
      const chunks = chunkArray(uris, sourcePlaylistId === LIKED_SONGS_ID ? 50 : 100);
      for (const chunk of chunks) {
        if (sourcePlaylistId === LIKED_SONGS_ID) {
          const ids = chunk.map(getTrackIdFromUri).filter(id => id !== '');
          if (ids.length > 0) {
            const token = await sdk.getAccessToken();
            if (!token) throw new Error("No access token");
            
            const response = await fetch("https://api.spotify.com/v1/me/tracks", {
              method: "DELETE",
              headers: {
                "Authorization": `Bearer ${token.access_token}`,
                "Content-Type": "application/json"
              },
              body: JSON.stringify({ ids })
            });

            if (!response.ok) {
              const errorBody = await response.text();
              throw new Error(`Failed to remove from Liked Songs: ${response.status} ${errorBody}`);
            }
          }
        } else {
          await sdk.playlists.removeItemsFromPlaylist(sourcePlaylistId, {
            tracks: chunk.map(uri => ({ uri }))
          });
        }
      }
      // Update index optimistically - no refetch needed
      updateTrackIndex(uris, sourcePlaylistId, 'remove');
      toast.success(`Removed ${selectedCount} tracks from current playlist`);
      
      setSelectedTrackUris(new Set());
    } catch (error) {
      console.error("Bulk Remove failed:", error);
      toast.error("Failed to remove tracks");
    } finally {
      setIsProcessing(false);
    }
  };
  const handleMove = async () => {
    if (!sdk || !targetPlaylistId) return;
    setIsProcessing(true);
    try {
      // Step A: Copy to target
      // Liked tracks API accepts max 50 IDs, playlist API accepts max 100 URIs
      const addChunks = chunkArray(uris, targetPlaylistId === LIKED_SONGS_ID ? 50 : 100);
      for (const chunk of addChunks) {
        if (targetPlaylistId === LIKED_SONGS_ID) {
          const ids = chunk.map(getTrackIdFromUri).filter(id => id !== '');
          await sdk.currentUser.tracks.saveTracks(ids);
        } else {
          await sdk.playlists.addItemsToPlaylist(targetPlaylistId, chunk);
        }
      }
      // Step B: Remove from source
      const removeChunks = chunkArray(uris, sourcePlaylistId === LIKED_SONGS_ID ? 50 : 100);
      for (const chunk of removeChunks) {
        if (sourcePlaylistId === LIKED_SONGS_ID) {
          const ids = chunk.map(getTrackIdFromUri).filter(id => id !== '');
          if (ids.length > 0) {
            const token = await sdk.getAccessToken();
            if (!token) throw new Error("No access token");
            
            const response = await fetch("https://api.spotify.com/v1/me/tracks", {
              method: "DELETE",
              headers: {
                "Authorization": `Bearer ${token.access_token}`,
                "Content-Type": "application/json"
              },
              body: JSON.stringify({ ids })
            });

            if (!response.ok) {
              const errorBody = await response.text();
              throw new Error(`Failed to remove from Liked Songs: ${response.status} ${errorBody}`);
            }
          }
        } else {
          await sdk.playlists.removeItemsFromPlaylist(sourcePlaylistId, {
            tracks: chunk.map(uri => ({ uri }))
          });
        }
      }
      // Update index optimistically - no refetch needed
      updateTrackIndex(uris, targetPlaylistId, 'add');
      updateTrackIndex(uris, sourcePlaylistId, 'remove');
      toast.success(`Moved ${selectedCount} tracks to ${playlists.find(p => p.id === targetPlaylistId)?.name}`);
      
      setSelectedTrackUris(new Set());
    } catch (error) {
      console.error("Bulk Move failed:", error);
      toast.error("Failed to move tracks");
    } finally {
      setIsProcessing(false);
    }
  };
  return (
    <div className="bg-green-600 px-6 py-3 flex items-center justify-between sticky top-0 z-20 shadow-lg animate-in slide-in-from-top duration-300">
      <div className="flex items-center gap-4">
        <Button 
          variant="ghost" 
          size="icon" 
          className="text-white hover:bg-green-700 h-8 w-8"
          onClick={() => setSelectedTrackUris(new Set())}
        >
          <X size={18} />
        </Button>
        <div className="flex flex-col">
          <span className="text-sm font-bold text-white">{selectedCount} tracks selected</span>
          <span className="text-[10px] text-green-100/80">Performing bulk operations...</span>
        </div>
      </div>
      <div className="flex items-center gap-3">
        <Select value={targetPlaylistId} onValueChange={(val) => setTargetPlaylistId(val || "")}>
          <SelectTrigger className="w-[200px] h-9 bg-green-700 border-none text-white focus:ring-0">
            <SelectValue>
              {targetPlaylistId ? playlists.find(p => p.id === targetPlaylistId)?.name : "Target Playlist"}
            </SelectValue>
          </SelectTrigger>
          <SelectContent className="bg-zinc-900 border-zinc-800 text-white">
            {playlists.filter(p => p.id !== sourcePlaylistId).map(playlist => (
              <SelectItem key={playlist.id} value={playlist.id} className="focus:bg-zinc-800 focus:text-white">
                {playlist.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <div className="flex items-center gap-2">
          <Button 
            variant="ghost" 
            size="sm" 
            className="text-white hover:bg-green-700 h-9 font-semibold gap-2"
            onClick={handleCopy}
            disabled={!targetPlaylistId || isProcessing}
          >
            {isProcessing ? <Loader2 size={16} className="animate-spin" /> : <Copy size={16} />}
            Copy
          </Button>
          <Button 
            variant="ghost" 
            size="sm" 
            className="text-white hover:bg-green-700 h-9 font-semibold gap-2"
            onClick={handleMove}
            disabled={!targetPlaylistId || isProcessing}
          >
            {isProcessing ? <Loader2 size={16} className="animate-spin" /> : <MoveHorizontal size={16} />}
            Move
          </Button>
          <AlertDialog>
            <AlertDialogTrigger>
              <Button 
                variant="ghost" 
                size="sm" 
                className="text-white hover:bg-red-700 h-9 font-semibold gap-2"
                disabled={isProcessing}
              >
                {isProcessing ? <Loader2 size={16} className="animate-spin" /> : <Trash2 size={16} />}
                Remove
              </Button>
            </AlertDialogTrigger>
            <AlertDialogContent className="bg-zinc-900 border-zinc-800 text-white">
              <AlertDialogHeader>
                <AlertDialogTitle>Are you absolutely sure?</AlertDialogTitle>
                <AlertDialogDescription className="text-zinc-400">
                  This will remove {selectedCount} tracks from the current playlist. This action cannot be undone.
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel className="bg-zinc-800 border-none text-white hover:bg-zinc-700">Cancel</AlertDialogCancel>
                <AlertDialogAction onClick={handleRemove} className="bg-red-600 text-white hover:bg-red-700 border-none">
                  Remove Tracks
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        </div>
      </div>
    </div>
  );
}
