# Chandigarh · Diamond Run

This decision supersedes the Chandigarh outing in [ADR 0022](./0022-deepen-house-play-with-an-authored-chandigarh-outing.md). The Night Room, its immutable lines, the other Salon tables and their contracts are unchanged.

## Play and pacing

Keep the existing House entry, audience gate and `sector-sprint` link. One run has five crossings. Each approaching diamond asks the player to choose a lane, lights a landmark and opens the next stretch. A larger crown closes the route at the lake. The Gallery can keep only the most recent full completion. Earlier editions remain readable.

| Stretch | What the player learns | Where to look |
| --- | --- | --- |
| Sectors 8 and 9 | Move between carts, choose a food lane, jump, then steer into a turn | A tandoor, café stools, multilingual boards and the peepal canopy |
| Sectors 10 and 11 | Slide, plan the exit from a row of book stalls and reverse direction | Museum roofs, cyclists, college frontage and market |
| Sector 17 | Time jumps over fountains while moving past planters | Neelam Cinema, colonnades and the plaza |
| Capitol Complex | Read a sequence of sun screens, reflecting pool, bend and concrete fins | The Assembly roof, High Court, Secretariat and Open Hand |
| Mohali, Panchkula and Sukhna | Combine the movements at the fastest pace, then line up for the crown | Stadium practice nets, terraces, cactus houses, boats and hills |

**City Run** uses late sun and populated sidewalks. **Zombie Run** uses the same course at night with a pulse gun. Its only targets are fictional zombies. Civilians leave the course. A second shot against armour or a lane change during recoil can be queued. Both courses permit a retry at the missed action or a direct assist.

Classic and Switchback use different fixed obstacles and lanes. Practice offers nine starting places without writing a Gallery result. An optional side lane offers one local dish at a time. Chole Bhature extends the next leap, Aloo Paratha covers a single missed physical move, and Golgappa clears armour with one aligned shot. A new dish replaces the old effect. A retry cannot refill a missed or used power-up. There are no scores, levels, unlocks, inventory, random drops or return incentives.

## Geography and interpretation

The user's “Madhgiri” is interpreted as the Gedi / Geri or Azaadi Route because of the [specific sequence of Sectors 8–11](https://www.hindustantimes.com/punjab/chandigarh-s-geri-route-is-now-azaadi-route-on-google-maps-it-is-but-a-small-victory/story-0vQdXSpvMM51TJbro8aU3O.html). The wording remains uncertain. The race compresses real places into a short continuous street. Angles, spaces between buildings, obstacle placement and the skyline are artistic choices. The **Tricity map** separately draws actual street geometry at an approximate local metre scale. It distinguishes Panchkula city from Pinjore. Use it for orientation and practice selection. It has no routing, live tiles, location requests or travel guidance.

- The [city plan](https://chandigarh.gov.in/general-information) informed the road hierarchy and planting. The [Sector 8C tandoor](https://indianexpress.com/article/cities/chandigarh/tricity-tandoor-stall-chandigarh-culinary-tradition-10276305/) and [Kalibard peepal](https://chandigarhtourism.gov.in/assets-tourism/pdf/30_Heritage_Trees_of_Chandigarh.pdf#page=5) anchor the opening streets.
- The [Architecture Museum](https://chdmuseum.gov.in/index.php/home/aboutarchitecturemuseum) has offset square volumes and opposed pyramids. [College material](https://www.gc11.ac.in/uploads/admission/PGGC11_Prospectus2026-27.pdf#page=1), the [pedestrian plaza](https://chandigarhtourism.gov.in/pages/page/sector17) and the [National Gallery of Portraits address](https://chdmuseum.gov.in/index.php/home/contactsMuseums) informed the next frontages.
- The [Chandigarh Administration’s account of the Capitol](https://chandigarh.gov.in/working) informed the arrangement of the Assembly and High Court, the Secretariat’s linear façade, court bays and sun screens. The actual cross axis spans 450 metres. The game shortens it for visibility.
- [Punjab Cricket Association](https://cricketpunjab.in/pdf/Terms-In-stadia-Advertisement-Rights.pdf#page=1) and [venue coverage](https://m.cricbuzz.com/cricket-series/13073/sher-e-punjab-t20-league-2026/venues/46/punjab-cricket-association-is-bindra-stadium) informed the Mohali ground. [Yadavindra Garden](https://panchkula.nic.in/tourist-place/yadavindra_garden_pinjore/) and the [Cactus Garden](https://haryanatourism.gov.in/places_of_interest/cactus-garden/) supplied distinct garden silhouettes.
- The [district profile](https://panchkula.nic.in/district-profile/) and [lake guide](https://www.incredibleindia.gov.in/en/chandigarh/chandigarh/sukhna-lake) informed the foothills, water, birds and promenade.
- [Incredible India's Chandigarh food guide](https://www.incredibleindia.gov.in/en/chandigarh/chandigarh/a-gastronomic-journey-through-must-try-local) describes chole bhature and aloo paratha. [Swiggy's local street food guide](https://blog.swiggy.com/food/a-guide-into-the-best-mouth-watering-street-foods-in-chandigarh/) also highlights gol gappas. These are three local favourites. We found no authoritative citywide top-three ranking. All effects are fictional.

### Street details and residents

- The [Sector 8 inner market reminiscence](https://www.tribuneindia.com/news/shaharnama/chandigarhs-most-happening-market-from-silence-to-razzle-dazzle/amp) informed the sweet corn soup sign and Aman’s fictional story. [Chandigarh’s flowering avenues](https://timesofindia.indiatimes.com/city/chandigarh/summer-blaze-of-red-gold/articleshow/131398207.cms) inspired the gold amaltas clusters among the gulmohar.
- The [sightseeing bus route](https://chandigarhtourism.gov.in/pages/page/hoho) includes the museum. The [Sector 17 plaza](https://chandigarhtourism.gov.in/pages/page/sector17) inspired the animated fountains. The [Rock Garden](https://chandigarhtourism.gov.in/rock-garden) and [Sukhna Lake](https://chandigarhtourism.gov.in/pages/page/sukhna-lake) inspired the mosaic courtyard, birds and boats. Their arrangement and colours are illustrative.
- The [district history](https://chandigarhdistrict.nic.in/about-district/) connects Chandi Mandir and the fort with the name Chandigarh. The [shrine board](https://www.mansadevi.org.in/chandi-temple.php) distinguishes the temple from the military station named after it. The history appears in the atlas and route notes. Neither site is a combat setting.
- The three generations are fictional adults. All nine looks are immediately available. The wardrobe renders the same rig as the run, with selection and text available without WebGL. Appearance stays in page memory. The selected character changes the model and closing line, keeping reach, timing, course, assistance and the Gallery result identical.

## Runtime and evidence

`sector-sprint.ts` owns distance, commands, fixed encounters, pads and completion. `sector-sprint-table.ts` owns input, the ten-minute foreground budget, pause and retry, text controls and the terminal transition. Blur, hidden tabs, pause and the exit confirmation suspend the budget. Reading while paused is allowed. Reload discards unfinished play. Text mode exposes the same landmarks, power-up decisions and actions without reflex timing. It handles reduced motion, unavailable WebGL and context loss. The action state stays in memory.

The renderer is a lazy local Three.js module with a shared road transform, batched scenery, animated crowds, jointed characters and adaptive resolution. [Asset provenance and map details](../../apps/house/src/assets/diamond-run.md) document the local data. The House worker precaches the map, art and renderer.

Use `npm run check` for types, engine, migration and build. The runner browser suite plays both modes through controls, exercises recovery and the optional pickups, and checks text play, reduced motion, practice, interruption and expiry. House, public-site and offline tests cover integration. Automated runs establish functional paths on tested browsers. They cannot establish enjoyment, cultural reception, exact geographical reproduction or installed-device acceptance.
