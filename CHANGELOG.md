# Changelog

All notable changes to this project are documented in this file.
The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [1.1.0] - 2026-12-10

### Added
- Re-up a strain you already have: the new bag joins that strain's history, and its grams, price, cost per gram and sessions-left estimate update to match.
- Typing the name of a strain you've had before offers to add the bag to its history instead of starting a new card.
- A strain's sheet lists every bag bought, and you can remove one with undo.
- Tapping the Re-up by tile on Tonight opens a re-up for the strain you're on.
- Give any strain its own foil pattern, metal and colour, and every bag of that strain wears it.
- The Foil settings show a live card that changes as you drag the colour slider, with a rainbow track that shows the colour you're picking.

### Changed
- A bag with no price can only be saved after you confirm it was free; free bags show as "Free" and are left out of Best value.
- Tonight now shows the strain card, then Since last and Re-up by, then the month so far, then the slider.
- Finished strains move to an Archive section on Strains, collapsed by default.
- Trends and spend count each bag on the day it was bought, and re-ups are labelled in the timeline.
- The CSV export includes a row for every bag bought.
- The colour shift slider now also affects the Cosmos foil.

### Removed
- The Time or note button and the Finish button on Tonight; finish a strain from its sheet in Strains.
