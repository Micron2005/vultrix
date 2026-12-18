"use client";
// "Talk to us" voice widget (ElevenLabs). Visitors start the call; the agent
// never calls out. Placement, colors and copy are set on the agent in
// ElevenLabs. See src/lib/voiceAgent.ts for the switches.

import Script from "next/script";
import { createElement } from "react";
import { VOICE_AGENT_SCRIPT_SRC, voiceAgentId } from "@/lib/voiceAgent";

export default function VoiceAgentWidget() {
  // Spelled out so Next inlines the NEXT_PUBLIC_ values at build time.
  const agentId = voiceAgentId({
    NEXT_PUBLIC_VOICE_AGENT: process.env.NEXT_PUBLIC_VOICE_AGENT,
    NEXT_PUBLIC_ELEVENLABS_AGENT_ID: process.env.NEXT_PUBLIC_ELEVENLABS_AGENT_ID,
  });
  if (!agentId) return null;
  return (
    <>
      {createElement("elevenlabs-convai", { "agent-id": agentId, "action-text": "Talk to us" })}
      <Script src={VOICE_AGENT_SCRIPT_SRC} strategy="lazyOnload" />
    </>
  );
}
