# Building the Addis map

[Play Echoes of Addis](ADDIS.md) to explore a compressed slice of the city. Start on Cameroon Street near Edna Mall. Head northwest toward the light rail, west to Meskel Square or southeast toward Ring Road. Compare the climb from Arat Kilo to Sidist Kilo with the approach to the airport. The same streets support the map, the overhead view, the 3D city, the route planner and the timed rides.

These notes describe the game. Use a current local map and operator information for real travel.

## How to read the data

The adapted geographic database is [addis-map.json](src/app/addis/addis-map.json), © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), available under the [Open Database License 1.0](https://opendatacommons.org/licenses/odbl/1-0/). It can also be downloaded from **City map → Map data**, including in the single-file version. The repository’s code license applies separately. The game makes no requests to a map or routing service.

The map draws on public OpenStreetMap extracts through [Overpass](https://wiki.openstreetmap.org/wiki/Overpass_API) on 27 December 2026. The main sample covers roads, rail and water. More focused samples cover green spaces, individual sites, rail stops and street connections that were hard to establish from major roads alone. The reference links below go to the sources directly. No map tiles are needed to play.

- The coordinate origin is 9.015° N, 38.765° E. Each step east adds 0.0001° longitude and each step south subtracts 0.0001° latitude. To plot a point in the game, use `x = (longitude - 38.765) * 10000` and `z = (9.015 - latitude) * 10000`. North is up on the city map.
- One game metre represents about eleven metres between geographic anchors. Streets, vehicles, people and entrances need room to interact, so widths, heights and building setbacks use their own scales. Route distances in the interface measure the playable path.
- The road layer has 72 polylines, 189 links and 141 distinct nodes, including bends and termini. Repeated endpoint coordinates identify the same node. `name` groups a continuous ride. Where the road name changes, `sections` gives the label on each successive link. The bilingual index includes 92 distinct street labels. Some local links have descriptive names and some Amharic labels are editorial transliterations. Swaziland Avenue is a correction. Its OpenStreetMap `name:am` tag read ስዊዘርላንድ, the word for Switzerland, on 27 December 2026, so the game uses ስዋዚላንድ.
- The 92 signed street names are searchable in Amharic and English. The map retains selected streets. Divided roads become a single centreline. Closely spaced junctions sometimes merge. The short airport access link, the forecourts and some connecting streets are simplified or fictional. Real side streets, construction closures, grades at kerbs and one-way restrictions are outside this model.
- The game generates shops, houses, fences, people, market stalls and vehicles locally. Their locations and stories are fictional. The [street layout](src/app/addis/city-layout.ts) keeps their footprints away from riding lanes, water, tracks and the sampled green spaces.

## Roads and landmarks

[The mayor’s Meskel Square project](https://www.addismayor.gov.et/cityprojects/mesquel-square-project) and [the city’s corridor programme](https://www.corridorandriverside.gov.et/Corridor) describe the links through Churchill, Bole and the historic centre. The northern route also draws on [coverage of the Entoto–Arat Kilo corridor](https://www.ena.et/web/eng/w/eng_7070040). The game keeps only the portion inside its boundary.

| In the game | Source and design choice |
| --- | --- |
| Bole | Africa Avenue runs southeast from Meskel Square. Search for **Bole Road** to find it. Check the split between Ghana Street and Namibia Avenue at Mike Leyland and Cape Verde streets. [Bole traffic signals](https://addisfortune.news/bole-road-gets-eight-traffic-lights) informed the junctions. The phase lengths and the fleet are game rules. |
| Arat Kilo and Sidist Kilo | [Meyazia 27 Square](https://www.openstreetmap.org/way/24278661) and [the Yekatit 12 roundabout](https://www.openstreetmap.org/way/200445113) put the monuments on central islands. The model widens both circles for buses and adds a two-way outer cycle path. The player can stop on King George VI Avenue to look across at either monument. |
| Holy Trinity | The [cathedral footprint](https://www.openstreetmap.org/way/43456286) runs east to west. The approach faces Niger Street. The twin towers, stained glass and forecourt refer to [Visit Addis Ababa’s description](https://visitaddisababa.et/explore/holy-trinity-cathedral-museum). |
| Africa Hall and the African Union | The broad glazed face and low roof refer to [UNECA’s presentation of Africa Hall](https://africahall.uneca.org/sites/default/files/documents/180809_africa-hall_executive-presentation_rev-c-edited.pdf). The [AU conference complex](https://au.int/sites/default/files/pressreleases/28946-pr-28_01_2012_18summit_pr_inauguration.pdf) has its own stop southwest of the centre. |
| Piassa and Legehar | [Taitu Hotel](https://www.taituhotel.com/index.html), [St George](https://www.visitethiopia.et/space/arada-gyorgis) and the [Lion of Judah](https://www.visitethiopia.et/space/the-lion-of-judah-statue) anchor the walk to the old station. |
| Parks and courtyards | The 29 green-space polygons include woodland, campus grounds, gardens and sports areas. See [the Ethnological Museum](https://visitaddisababa.et/explore/ethnological-museum), [Sheger Park](https://visitethiopia.et/space/sheger-park), [local building traditions](https://www.thereporterethiopia.com/5800/) and [the Addis Ababa Book of Patterns discussion](https://pure.tudelft.nl/ws/portalfiles/portal/52871878/C5.1.E05.pdf#page=10). |

The [field guide](src/app/addis/field-guide.ts) pairs all 16 stops with sources. Street notes use the live scene. The overhead view uses original drawings. A note is read from a nearby public approach, so its pin can be offset from the building. The [urban street design manual](https://africa.itdp.org/wp-content/uploads/2023/10/Ethiopia-Urban-Street-Design-Manual-250306.pdf#page=40) and [cycle network plan](https://africa.itdp.org/wp-content/uploads/2023/10/Addis-Ababa-Cycle-Network-Plan-2023-2032-231026.pdf) informed the lane treatment. The game extends continuous bicycle lanes across its street network for play. Real coverage varies.

## Rail and hills

The [operator’s network overview](https://aalrt.gov.et/aboutus) describes the two light rail lines. The [line map](https://addismetro.com/metro-map/), [Green line](https://addismetro.com/green-line/) and [Blue line](https://addismetro.com/blue-line/) give the station order. Compare these with the OSM station points, including [node 3305993587](https://www.openstreetmap.org/node/3305993587) and [node 3752876620](https://www.openstreetmap.org/node/3752876620).

The game includes 24 stops. St. Lideta, Tegbared, Mexico, Legehar and Stadium are shared. The [route planner](src/app/addis/railway.ts) prefers a direct train and breaks ties using the earliest change along the first line. The models follow two continuous tracks. The shared viaduct, short platforms, service intervals and travel times are for play. A train on this map gives no information about current service.

SRTM elevation data courtesy of the US Geological Survey, via [Mapzen Terrain Tiles](https://registry.opendata.aws/terrain-tiles/). See [the data sources and attribution](https://github.com/tilezen/joerd/blob/master/docs/attribution.md). To check the profile against the Skadi height tiles, use these steps.

1. Read `N08E038.hgt.gz` and `N09E038.hgt.gz` as 3,601 by 3,601 big-endian signed 16-bit values. Rows run north to south. Adjacent tiles share a border.
2. For every 80 map units from −400 to 400 on both axes, convert the point to latitude and longitude. Take the median of the 15 by 15 samples around the nearest cell, retaining elevations between 1,900 and 3,300 metres. The resulting 121 heights are in [terrain.ts](src/app/addis/terrain.ts).
3. Split each cell on its northeast–southwest diagonal. The road surface, riders and cameras use the same triangles. Subtract 2,365 metres and divide by 11 to get the game height. The map shows the interpolated elevation before those adjustments. Smoothing removes small dips and some building and canopy effects.
4. For the horizon, look outward from the map origin every five degrees. Sample at 175-metre intervals in three overlapping distance bands, 3.9–7.5 km, 5.6–11.5 km and 8–18.5 km. Use the steepest rise per kilometre in each sector. [The skyline](src/app/addis/city-gardens.ts) separates and exaggerates these layers so the hills stay visible behind the buildings.

## Local references for play

- [UNEP’s account of Menged Le Sew](https://www.unep.org/en/news-and-stories/story/ethiopian-open-streets-days-sees-pedestrians-take-over-roadways) inspired the car-free running club. Its members and courses are fictional.
- [Gebeta rules, section 1.2.1](https://www.mdpi.com/2227-7102/15/10/1365) describe the two rows of six homes, relay sowing and groups of four. The café uses a playable variant. The opponents, tournament, tie rules and rewards belong to this game.
- [Addis sports fields](https://addissport.gov.et/en/fields), [Bole community projects](https://www.ena.et/web/eng/w/eng_8907265) and [the mapped pitch](https://www.openstreetmap.org/way/752401911) informed the Sunday game. The [IFAB pitch dimensions](https://www.theifab.com/laws/latest/the-field-of-play/) give a 7.32 m by 2.44 m goal and 11 m penalty mark. The shootout uses three pairs of kicks and up to two extra pairs.
- [The Addis Ababa environmental assessment](https://www.eep.com.et/wp-content/uploads/2025/05/DRAFT_ESIA_for_ADDIS_ABABA_TL_REHABILITATION_AND_UPGRADING_PROJECT.pdf#page=88) describes the main rains from June to September. Kiremt is a player choice in the game. Wet surfaces use a local height and colour grid of the nearby buildings.

## Spotting misplaced bends

[The street survey](scripts/addis-survey.mjs) takes local JSON exports from Overpass. Run it from `web/`. Use `out geom` so each way carries its coordinates. This query gives a starting sample. A more detailed export of connecting streets can be passed as a second file.

```overpass
[out:json][timeout:60];
way["highway"~"^(trunk|primary|secondary|tertiary)$"](8.975,38.725,9.055,38.805);
out geom;
```

```sh
node scripts/addis-survey.mjs roads.json > survey.json
node scripts/addis-survey.mjs --map previous-map.json roads.json > previous.json
```

For a version comparison, use the same input extracts in both runs. The script checks eleven equally spaced interior points per game link. It finds the nearest road segment within 45° of the link in either direction and records its OpenStreetMap way ID and the gap in metres. Look at the largest gaps first. A nearby parallel street can hide a mistake. A missing side street can exaggerate the gap. This check cannot establish the correct name, the turn rules or the safety of an actual ride.

The December 27 check used two local extracts with 3,702 distinct road ways, including some smaller streets. It flagged a straight cut across the bend of Niger Street, the approach to Megenagna and the streets west of Piassa. The revised sample of 2,079 points had a median gap of 15.3 m and a 95th percentile of 79.4 m. This is a comparison with the same source used to draw the map. Moving the entire street network 200 m east purely as a check raised the median gap to 84.7 m. The game preserves a fictional connection from Mali Avenue to the west of St George so the cathedral and the record shop stay clear of riders. Later exports and different road selections will give different results.

## Checking a change

From `web/` after installing the locked dependencies, run the following commands one at a time. For a reproducible guest build, leave the optional Supabase URL and publishable key variables empty.

```sh
npm run typecheck
npm test
FIDEL_ADDIS_SOAK=1 npm test -- addis-navigation.test addis-traffic.test
FIDEL_BASE=/fidel/ npm run build:addis
FIDEL_BASE=/fidel/ FIDEL_E2E_PREBUILT=1 FIDEL_E2E_SUITE=journeys npm run e2e
FIDEL_BASE=/fidel/ FIDEL_E2E_PREBUILT=1 FIDEL_E2E_SUITE=street npm run e2e
node scripts/addis-benchmark.mjs build/Echoes-of-Addis.html
```

`FIDEL_ADDIS_SOAK=1` adds a longer simulation. An upgraded bicycle visits all 56 ordered pairs of residents at 20, 30 and 60 updates per second with changing traffic departure times. A separate hour of signal checks counts entries and tests the light facing each arriving driver. These tests check simulated travel. Use the browser benchmark below to measure drawing performance.

The [map tests](tests/unit/addis-map.test.ts) check that crossings have shared nodes, pins have safe landings, and directions can use the mapped streets. The [roundabout tests](tests/unit/addis-roundabouts.test.ts) check clearance with the largest bus on every simulated turn and check the cycle path in both directions. The [rail tests](tests/unit/addis-rail.test.ts) exercise all 552 ordered station pairs.

To compare two versions, give [the benchmark](scripts/addis-benchmark.mjs) the earlier and later single-file builds as arguments in that order. It alternates their order across trials. Each run opens a fresh offline context, checks movement, measures intervals between rendered frames and selects a route to Almaz. It also reports the renderer, drawing buffer size and changes, pauses over 90 ms, first visible map control, geometry counts and browser errors. Compare the same view and renderer. `WEATHER=clear,rain` adds a rain run for builds that support it. Set `ORIGIN=merkato` to visit Almaz first and measure the return route to Hana.

The first 650 ms of movement has separate frame counts, pauses and a worst interval. The main sample lasts 3,200 ms by default. Use `SAMPLE_MS=12000` to observe a longer ride. A gap crossing the boundary counts in the sample where it ends. A long ride may come to a stop at an obstacle, so check the distance as well as the frame rate.

Desktop Chromium, Pixel 7 and iPhone 15 here are Playwright configurations. Software rendering, the host GPU, screen refresh rate, browser load and power state affect these timings. Measure sustained play on target hardware before making device performance claims.
