# Tiff & Reco Digital Twin Engine

This is the product direction for the private Upfront 360 performance engine. It connects approved Tiff and Reco references to the cinematic production rooms without treating a private conversation as a publishable episode or inventing personal beliefs.

## Product contract

- Tiff AI and Reco AI have separate voice, personality, expression, and performance profiles.
- The shared chemistry layer handles banter, laughter, reactions, affection, disagreement, and conversational timing.
- The cinematic studio consumes those profiles in AI Episodes, Live Avatar, Co-Host, Guest Green Room, and Director Editor.
- Real Tiff + AI Reco and Real Reco + AI Tiff are first-class production modes.
- Authorized guests can have a private character profile and appear in any room.

## Privacy boundary

The original natural conversation is reference material. It stays in the private reference vault and is not placed in the repository, Firebase, or a public episode. The browser-local vault stores reference blobs and metadata in IndexedDB, supports local preview and explicit removal, and makes no remote upload. Browser storage is profile- and device-specific and is not encrypted by this app; do not use a shared device for sensitive recordings. Clearing site data can erase local references, so keep the original source files separately.

## Pipeline

1. Reference vault: preserve source media and consent metadata.
2. Audio preprocessing: normalize and inspect a working copy.
3. Speaker and TV separation: produce local speaker turns without replacing the original.
4. Personality and chemistry profiling: extract speaking patterns, reaction timing, and scene direction.
5. Voice and performance render: use approved local audio, measured timing, captions, and facial motion.
6. Studio integration: drive autonomous episodes, live avatars, hybrid hosting, guests, and the Director Editor.

The first four stages are explicitly marked planned in the UI until a local audio pipeline is connected. The existing renderer and cinematic rooms remain usable with approved local voice packs and fallback performance audio.
