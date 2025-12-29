"use client";

import React, { useState } from "react";
import { useSpotify, LIKED_SONGS_ID } from "@/lib/contexts/SpotifyContext";
import { PlaylistSidebar } from "./PlaylistSidebar";
import { TrackList } from "./TrackList";
import { CrossReferencePanel } from "./CrossReferencePanel";
import { BulkActionBar } from "./BulkActionBar";
import { Track } from "@spotify/web-api-ts-sdk";

export function Dashboard() {
  const { user, logout } = useSpotify();
  const [selectedPlaylistId, setSelectedPlaylistId] = useState<string>(LIKED_SONGS_ID);
  const [activeTrack, setActiveTrack] = useState<Track | null>(null);
  const [selectedTrackUris, setSelectedTrackUris] = useState<Set<string>>(new Set());

  return (
    <div className="flex flex-col h-screen overflow-hidden bg-black text-white">
      {/* Header */}
      <header className="flex items-center justify-between px-6 py-4 border-b border-zinc-800 bg-black z-10">
        <div className="flex items-center gap-4">
          <h2 className="text-xl font-bold tracking-tight">Spotify Playlist Manager</h2>
        </div>
        <div className="flex items-center gap-4">
          <span className="text-sm text-zinc-400">Logged in as {user?.display_name}</span>
          <button 
            onClick={logout}
            className="text-sm font-medium text-zinc-400 hover:text-white transition-colors"
          >
            Log Out
          </button>
        </div>
      </header>

      <div className="flex flex-1 overflow-hidden">
        {/* Sidebar */}
        <PlaylistSidebar 
          selectedPlaylistId={selectedPlaylistId} 
          onSelectPlaylist={setSelectedPlaylistId} 
        />

        {/* Main Content */}
        <main className="flex-1 flex flex-col min-w-0 bg-[#121212] overflow-hidden relative">
          {/* Bulk Action Bar - Sticky/Floating */}
          <BulkActionBar 
            selectedTrackUris={selectedTrackUris}
            setSelectedTrackUris={setSelectedTrackUris}
            sourcePlaylistId={selectedPlaylistId}
          />

          <div className="flex-1 flex overflow-hidden">
            <div className="flex-1 flex flex-col min-w-0">
              <TrackList 
                playlistId={selectedPlaylistId}
                activeTrack={activeTrack}
                setActiveTrack={setActiveTrack}
                selectedTrackUris={selectedTrackUris}
                setSelectedTrackUris={setSelectedTrackUris}
              />
            </div>

            {/* Right Panel */}
            <CrossReferencePanel 
              activeTrack={activeTrack}
            />
          </div>
        </main>
      </div>
    </div>
  );
}
