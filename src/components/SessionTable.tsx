import { useState, type ComponentProps } from "react";
import type { Mode } from "../data/prompts";
import { useRoom } from "../lib/use-room";
import { ChatDock } from "./ChatDock";
import { GameView } from "./GameView";
import { Summary } from "./Summary";
import type { PlayerProfile } from "../lib/profile";

export function SessionTable({
  session,
  onStart,
  profile,
  onProfileNameChange,
  ...props
}: ComponentProps<typeof GameView> & {
  onStart: (mode: Mode) => void;
  profile: PlayerProfile;
  onProfileNameChange: (name: string) => void;
}) {
  const room = useRoom(session.id, session, profile, onProfileNameChange);
  const [chatOpen, setChatOpen] = useState(false);
  return (
    <div className={chatOpen ? "table-with-chat" : ""}>
      {session.finished ? (
        <Summary session={session} onHome={props.onHome} onStart={onStart} />
      ) : (
        <GameView session={session} {...props} />
      )}
      <ChatDock room={room} onOpenChange={setChatOpen} />
    </div>
  );
}
