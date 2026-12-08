import { ClerkProvider } from "@clerk/react";
import { Analytics } from "@vercel/analytics/react";
import { CurrentUserProvider } from "./lib/CurrentUserContext";
import Routes from "./Routes";

const CLERK_PUBLISHABLE_KEY = import.meta.env.VITE_CLERK_PUBLISHABLE_KEY;

if (!CLERK_PUBLISHABLE_KEY) {
  throw new Error("Missing VITE_CLERK_PUBLISHABLE_KEY environment variable");
}

// Vercel Web Analytics: no cookies; Vercel counts visitors by a hash of the request
// and drops it after 24 hours (Privacy Policy §8, Terms §12). The address is sent
// without its query string, because invite links carry a Clerk ticket there. Only
// in a production build: under `vite` the script's /_vercel/insights path doesn't exist.
const withoutQuery = (event) => {
  const url = new URL(event.url);
  url.search = "";
  return { ...event, url: url.toString() };
};

function App() {
  return (
    <ClerkProvider publishableKey={CLERK_PUBLISHABLE_KEY}>
      <CurrentUserProvider>
        <Routes />
      </CurrentUserProvider>
      {import.meta.env.PROD && <Analytics mode="production" beforeSend={withoutQuery} />}
    </ClerkProvider>
  );
}

export default App;
