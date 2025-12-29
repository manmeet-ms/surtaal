"use client";

import { useSpotify } from "@/lib/contexts/SpotifyContext";
import { Button } from "@/components/ui/button";
import { Dashboard } from "@/components/Dashboard";
import { Music2 } from "lucide-react";

export default function Home() {
  const { isAuthenticated, isLoading, login, user } = useSpotify();

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="w-12 h-12 border-4 border-green-500 border-t-transparent rounded-full animate-spin"></div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen px-4 text-center">
        <div className="mb-8 p-6 bg-green-500/10 rounded-full border border-green-500/20">
          <Music2 size={64} className="text-green-500" />
        </div>
        <h1 className="text-4xl md:text-6xl font-bold mb-4 tracking-tight">
          Spotify <span className="text-green-500">Playlist Manager</span>
        </h1>
        <p className="text-lg md:text-xl text-zinc-400 mb-12 max-w-2xl">
          A powerful tool for bulk organizing your Spotify library. 
          Move, copy, and cross-reference your tracks with ease.
        </p>
        <Button 
          onClick={login} 
          size="lg" 
          className="bg-green-500 hover:bg-green-600 text-black font-bold h-14 px-8 text-lg rounded-full transition-all hover:scale-105 active:scale-95"
        >
          Login with Spotify
        </Button>
      </div>
    );
  }

  return <Dashboard />;
}