import { useAuth0 } from "@auth0/auth0-react";
import { useCallback } from "react";

// The signed-in user's Auth0 ID token, for requests where the server checks
// who is asking. Refreshes it when it's about to expire.
export function useIdToken() {
  const { getIdTokenClaims, getAccessTokenSilently } = useAuth0();
  return useCallback(async () => {
    let claims = await getIdTokenClaims();
    if (!claims?.exp || claims.exp * 1000 < Date.now() + 60 * 1000) {
      try {
        await getAccessTokenSilently({ cacheMode: "off" });
        claims = await getIdTokenClaims();
      } catch {
        // the server answers 401 and says to sign in again
      }
    }
    return claims?.__raw ?? "";
  }, [getIdTokenClaims, getAccessTokenSilently]);
}
