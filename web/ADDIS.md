# Echoes of Addis

In Fidel Web, choose **Explore Addis** on Today or Practice. On the first ride, head straight along the green bicycle lane to meet Hana. She needs three radio recordings. You can visit them in any order, ride past them or stop for a conversation.

The city compresses real places into a small fictional street network. The distances are for gameplay. The people, dialogue, meetings and reconstructions are fictional.

<p>
  <img src="../.github/readme/addis-street.png" width="230" alt="The cyclist approaches Edna Mall alongside a blue and white minibus on Cameroon Street.">
  <img src="../.github/readme/addis-greeting.png" width="230" alt="Hana greets the rider. Three Amharic replies have pronunciation controls and English translations.">
</p>

## How to play

| Action | Keyboard | Touch |
| --- | --- | --- |
| Travel | W, A, S, D or arrow keys | Drag the stick |
| Boost | Hold Shift | Hold the double arrow |
| Change ride | B | Tap the walking or vehicle icon |
| Look around | Drag across the street | Drag across the street |
| Talk, tune in or investigate | E | Tap the nearby action |
| Pick a destination | M | Tap the circular map |
| Change your look or spend XP | J | Tap your level |
| Take a postcard in street view | P | Tap the camera |
| Get help | Escape | Tap the settings icon |

Choose **Guide me** to follow a route automatically. Steer to take over. In present-day Addis, **Take minibus** skips the ride. Street view uses WebGL 2. The aerial view keeps the same destinations, conversations, upgrades and historical activities. Switch views or limit motion from **How to play**. Choose **Ride sounds** there for optional street ambience, footsteps and vehicle sounds. They start off, pause in menus and conversations, and turn off when you exit the game.

## Conversations and progress

Tap a speaker to hear a generated pronunciation before answering. Your rider reads the selected phrase aloud. You can switch this off in **How to play**. Your first conversation starts with English translations. Later questions give a short language cue. **Show English** reveals the meanings for that question. Each new correct reply awards 12 game XP and 2 Fidel XP. A miss costs up to 3 game XP and can weaken the relationship. A successful reply strengthens it. After a conversation, practice with any resident or historical guide to rebuild trust. Practice changes your bond and leaves both XP totals alone.

After your first correct reply, open **Rider journal → People → My phrases**. Listen at normal speed or 0.75× and check the meaning. Your newest replies come first. Looking back leaves XP and bonds unchanged.

Slow down in street view to see passersby use phrases you’ve learned. Turn off **Street translations** in **How to play** to hide the English in speech bubbles. This setting is separate from **Show English** in conversations. Some phrases depend on the neighborhood. Look for prices near Almaz or an order for coffee near Lily.

Choose **Make plans** after the third reply with Hana or Dawit, or return to arrange a second meeting. At three bond points you can go as friends. At five, you can choose a date instead. Practice before choosing if you want to raise your bond. The choice lasts for that outing. The map follows them to the new meeting place.

For a repeatable listening mission, open **Rider journal → Relay**. Visit three people and match each recording to its English label. Use **Read Amharic** for silent play. A correct run earns 16 game XP. Each miss costs up to 2 game XP. Pause the relay to save your place. Relays leave your course XP and relationships unchanged.

Spend game XP on gears, shoes, a jacket and a motorcycle. In **Customize rider**, choose a look and how friends greet you. The default greeting works for anyone. The two forms of “Welcome” are optional and independent of your appearance. Your level reflects total game XP earned. Spending and missed answers leave your level and Fidel lesson XP intact. The archive records the broadcasts and the optional clues you collect.

## Three broadcasts and a bonus trip

| Destination | Historical background | In the game |
| --- | --- | --- |
| Africa Hall, 25 May 1963 | [African Union charter archive](https://au.int/en/treaties/oau-charter-addis-ababa-25-may-1963) and [UNECA’s history of the hall](https://africahall.uneca.org/node/10) | Meet Mekdes, help a delegate and identify the founding document. |
| Adwa, 1 March 1896 | [The Open University on the Battle of Adwa](https://www.open.edu/openlearn/mod/oucontent/view.php?id=142149&section=2) | Meet Aster, ask for water and send the news from the ridge. |
| Aksum, 31 July 2008 | [UNESCO’s account of the reinstallation](https://whc.unesco.org/en/news/456/) | Meet Yonas and record the final lift. |
| Gondar, from 1636 | [UNESCO on Fasil Ghebbi](https://whc.unesco.org/en/list/19) and [the successive building campaigns](https://whc.unesco.org/en/activities/156/) | Offer to help Abel build the palace. A time lapse compresses generations of work. |

Answer the guide, visit the event, then choose **See the moment**. Return to the same spot in Addis with the same vehicle. Explore the lilac markers for optional clues. When all three broadcasts are restored, join Hana on air to unlock evening rides and the bonus signal **Stone by stone**. Find it near Legehar to visit Gondar.

## Saving and offline use

The browser keeps your ride locally. A Fidel course backup includes your Fidel XP. The ride, wardrobe, friendships, and in-game XP stay on this browser profile. Clearing site data can erase them. A warning appears if the browser cannot save or another tab has already saved a newer version.

How to play remembers your view and motion choices in this browser. If you choose **Add guest progress** on a site with accounts enabled, your guest ride moves to the account on this device. If the account already has a ride, both stay separate. Ride details stay out of the account sync.

For offline play on the website, open the app online first and choose **How to play → Save game clips**. History source links need a connection. Postcards download locally when you choose **Save postcard**.

## Reusing the cast

From `web/`, run `node scripts/addis-cast.mjs` after installing dependencies. The exporter writes to `build/addis-cast/` and works without a GPU. Its optional first argument selects another output directory.

Each resident and guide has a rigged GLB and a matching WebP portrait. The folder also has eight rider looks and two mounted riders. Open a GLB in a glTF 2.0 viewer or import it into Blender. Use material preview to see the vertex colors. The mesh and skeleton are self-contained. `cast.json` gives the file names, character seeds, roles, places and motion clips.

People on foot have **Idle**, **Walk**, **Run**, **Wave**, **Welcome** and **Nod**. The first three loop. The bicycle and motorcycle include **Idle**, **Ride** and **Turn**. The motion stays in place. For a travelling shot, move the character along the path at the clip's listed speed in metres per second. The game uses metres, Y up and forward along negative Z.

The live game builds its cast from `makePerson` in `src/app/addis/people.ts`. Reuse the same character ID and seed for a returning speaker. Keep earned task IDs stable so returning players keep their progress. Give a new encounter its own task ID.

The exporter reloads each GLB, compares vertex colors and triangles, and samples the poses and motion between keyframes. It eases the last fifth of each loop to meet the opening pose. The report separates these transitions from other samples. Generated GLBs stay outside the website bundle.

To package the models from a fresh default output directory with the `zip` command, run this from `web/`.

```sh
(cd build/addis-cast && zip -X - *.glb *.webp cast.json README.md LICENSE) > build/Echoes-of-Addis-Cast.zip
```

## Development

The game loads on the `#/addis` route relative to the site base. From the web directory, install dependencies with `npm ci`, then run the checks below.

```sh
npm test
npm run build
FIDEL_BASE=/fidel/ npm run e2e -- addis
```

Run `npm run build:addis` to produce `build/Echoes-of-Addis.html`. The browser can open this file directly. It bundles the game, its images, pronunciation clips, Ethiopic font and licenses. Its save slot is separate from the website. The ordinary website build does not include this extra copy.

The game uses existing phrase IDs and the active audio manifest. Edit the scenes in `src/app/addis/stories.ts`. Keep questions, tips and source links together. Test each route in both views. The game reuses character rigs for live play and artwork. To regenerate the checked-in portraits and cover, install Blender and Playwright Chromium, then run `node scripts/addis-portraits.mjs` and `node scripts/addis-cover.mjs`. Set `BLENDER` to the executable path if it is outside the command search path. Players do not need Blender. The street ambience in `public/addis/avenue.mp3` was generated with Sound for the game. The movement effects use Web Audio and the current rider speed.
