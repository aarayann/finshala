// Lets any part of the app open the global "Ask Finshala" chatbot.
export const OPEN_CHAT_EVENT = "finshala:open-chat";
export const openChat = () => window.dispatchEvent(new Event(OPEN_CHAT_EVENT));
