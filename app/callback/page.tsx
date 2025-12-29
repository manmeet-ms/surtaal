"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { getSpotifySDK } from "@/lib/spotify";

export default function CallbackPage() {
  const router = useRouter();

  useEffect(() => {
    async function handleAuth() {
      try {
        const sdk = getSpotifySDK();
        await sdk.authenticate();
        router.push("/");
      } catch (error) {
        console.error("Authentication callback error:", error);
        router.push("/");
      }
    }

    handleAuth();
  }, [router]);

  return (
    <div className="flex items-center justify-center min-h-screen bg-black text-white">
      <div className="flex flex-col items-center gap-4">
        <div className="w-12 h-12 border-4 border-green-500 border-t-transparent rounded-full animate-spin"></div>
        <p className="text-xl font-medium">Authenticating with Spotify...</p>
      </div>
    </div>
  );
}
