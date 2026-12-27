# Echoes of Addis · Cast

Start with Hana.glb. Import it as glTF 2.0, use material preview for the vertex colors, then choose Wave or Welcome from its animation clips. Hana.webp is her matching portrait.

## What's included

- Eight city residents and four historical guides. Each has a GLB and a matching portrait.
- Eight rider appearances on foot. Their filenames start with Rider-.
- A rider and bicycle together in Rider-Bicycle.glb, and a helmeted rider and motorcycle in Rider-Motorcycle.glb.
- cast.json lists the mapping from characters to files and gameplay IDs, plus clip lengths in seconds, loop flags and travel speeds in metres per second.

## Motion

The figures stand on the ground at the origin. The GLBs use metres with Y up and negative Z forward. The files include a parented skeleton with shoulder, elbow, hand, hip, knee and foot pivots. Joints ending in _length stretch the low-poly limb segments.

Characters on foot have looping Idle, Walk and Run clips. Play Wave, Welcome and Nod once for greetings and responses. The two mounted riders have Idle, Ride and Turn. The steering animation in Turn affects the rider and vehicle. It leaves the overall route and heading to the animator.

Movement is in place. Animate the whole character along your path for a travelling shot. Walk and Run use the same gait timing as the game. Ride and Turn are three-second takes. For longer rides, use the live generator in web/src/app/addis/people.ts or plan a cut between takes.

The GLBs contain their colors, rigs and animation. There are no external texture downloads. The WebP portraits work independently in portraits and menus. These are original fictional characters created for the game.

The source checkout includes the export command in web/ADDIS.md. See LICENSE for reuse terms.
