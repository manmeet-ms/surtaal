import { SpotifyApi, Scopes } from "@spotify/web-api-ts-sdk";

const CLIENT_ID = process.env.NEXT_PUBLIC_SPOTIFY_CLIENT_ID || "";
const REDIRECT_URI = typeof window !== "undefined" ? `${window.location.origin}/callback` : "";

// Define all required scopes based on PRD requirements
export const SPOTIFY_SCOPES = [
  ...Scopes.playlistRead,
  ...Scopes.playlistModify,
  ...Scopes.userLibraryRead,
  ...Scopes.userLibraryModify,
  "playlist-read-private",
  "playlist-read-collaborative",
  "playlist-modify-public",
  "playlist-modify-private",
  "user-library-read",
  "user-library-modify"
];

let sdk: SpotifyApi | null = null;

export function getSpotifySDK(): SpotifyApi {
  if (!CLIENT_ID) {
    throw new Error("NEXT_PUBLIC_SPOTIFY_CLIENT_ID is not set in environment variables.");
  }

  if (!sdk) {
    if (typeof window !== "undefined") {
      sdk = SpotifyApi.withUserAuthorization(
        CLIENT_ID,
        REDIRECT_URI,
        SPOTIFY_SCOPES
      );
    } else {
      // Return a non-functional SDK for SSR
      sdk = SpotifyApi.withClientCredentials(CLIENT_ID, "DUMMY_SECRET");
    }
  }
  return sdk;
}
