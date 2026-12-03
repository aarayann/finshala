import { lazy, Suspense, useEffect, useState } from "react";
import { MessageCircle, X } from "lucide-react";
// Loaded on first open: most visits never use the chat
const GlobalChatbot = lazy(() => import("./GlobalChatbot").then((m) => ({ default: m.GlobalChatbot })));
import { OPEN_CHAT_EVENT } from "@/lib/chat-events";

/**
 * Launcher for the global "Ask Finshala" assistant.
 * A plain brand button: readable label, 48px target, no decorative shader.
 */
export function PulsingCircle() {
  const [isChatOpen, setIsChatOpen] = useState(false);
  const [everOpened, setEverOpened] = useState(false);
  useEffect(() => { if (isChatOpen) setEverOpened(true); }, [isChatOpen]);

  // Escape closes the chat; handled here so it works before the chat chunk has loaded
  useEffect(() => {
    if (!isChatOpen) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setIsChatOpen(false); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [isChatOpen]);

  // Allow other parts of the app (e.g. landing page CTA) to open the chat
  useEffect(() => {
    const open = () => setIsChatOpen(true);
    window.addEventListener(OPEN_CHAT_EVENT, open);
    return () => window.removeEventListener(OPEN_CHAT_EVENT, open);
  }, []);

  return (
    <>
      <button
        type="button"
        aria-label={isChatOpen ? "Close Ask Finshala chat" : "Open Ask Finshala chat"}
        aria-expanded={isChatOpen}
        onClick={() => setIsChatOpen(!isChatOpen)}
        className="btn-secondary btn-sm fixed bottom-5 right-5 z-[2000] bg-background md:bottom-8 md:right-8"
      >
        {isChatOpen ? <X className="h-5 w-5" aria-hidden="true" /> : <MessageCircle className="h-5 w-5" aria-hidden="true" />}
        <span className="hidden sm:inline">{isChatOpen ? "Close" : "Ask Finshala"}</span>
      </button>

      {everOpened && (
        <Suspense fallback={null}>
          <GlobalChatbot isOpen={isChatOpen} onClose={() => setIsChatOpen(false)} />
        </Suspense>
      )}
    </>
  );
}

export default PulsingCircle;
