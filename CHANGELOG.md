# Changelog

All notable changes to this project will be documented in this file.

The format is based on Keep a Changelog,
and this project does not follow Semantic Versioning, here's what we do instead:

- Major version bumps are very rare and we reserve them for special changes that signify a paradigm shift of some kind.
- Minor version bumps are released on a regular cadence.
- Patch version bumps are for bugfixes and hotfixes.

## [Unreleased]

### Changed

- **Move Block(s) - DNP (mbdnp)** opens one dialog instead of two. The date box has focus, Enter moves the block, and the resolved daily note title shows as you type. An empty box means tomorrow, and `+10`, `-3`, `+2w`, `+1m` and `+1y` are offsets from today. A block reference is always left where the block was (delete it if you don't want it), and the "Leave Block Reference?" question is gone.

### Fixed

- **mbdnp** moves blocks to the top of the daily note, as its prompt always said, instead of the bottom.
- **mbdnp** no longer moves blocks to today's page when it can't read the date. The dialog says so and keeps the block where it is.

## [1.12.0] - 2026-11-07

### Added

- Live Preview can open editable block references when **Include block references** is enabled.

### Changed

- Daily Note Popup has a visible title bar and a lower-right resize handle. Move and resize it with the mouse or keyboard, and minimize and restore it in place. The popup remembers its size and position.

## [1.11.0] - 2026-11-06

### Added

- Command Palette+ commands to override blocks' shared fold default as collapsed or expanded, primarily for other people's blocks in multiplayer graphs. They act on selected blocks or the focused block and are also available from the block and multiselect right-click menus.

## [1.10.1] - 2026-11-04

### Fixed

- Live Preview windows can move and resize across both Roam sidebars instead of staying confined to the center pane.

## [1.10.0] - 2026-10-29

### Added

- Live Preview windows can be moved, resized, pinned, and minimized in place. Pinned pages return after reloading Roam with their saved position, size, and minimized state.
- Live Preview settings now include width presets and an editable sample preview. Try changes before saving them in WorkBench's extension settings.

### Changed

- The settings sample floats across the full screen, with collapsible controls for more room to move and resize it.
- Existing Live Preview settings are imported once from `42Setting` blocks. Other WorkBench features keep their existing settings.

### Fixed

- Disabling WorkBench during the first Live Preview settings migration no longer allows delayed startup to reactivate features.
- Keep unpinned previews open while the pointer moves into editable Roam content, preserve native block bullets, and align person-page icons with their titles.
- Remove extra spacing inside the settings example page link.
- Live Preview's resize control has its own corner outside the scrolling area, including at small sizes.
- Disabling Live Preview removes its event listeners, timers, and rendered pages while preserving saved pinned windows.

## [1.9.0] - 2026-08-24

### Added

- Weekly note page SmartBlocks command - `<%WEEKLYNOTEPAGE:In one week%>` uses SmartBlocks’ `DATE` command to resolve natural-language dates and `DATEBASIS` into the configured WorkBench weekly page title, creating and initializing the page from the weekly template when it is missing or empty.

## [1.8.1] - 2026-06-28

### Fixed

- Weekly note navigation placement - Navigation buttons now render after Roam's title display container instead of inside the title DOM.
- Intermittent weekly note buttons - Weekly note navigation now renders from the title observer so buttons appear when Roam loads the title after hash navigation.
- Sidebar title cleanup - Removing a right-sidebar page title no longer clears the main weekly note navigation.

## [1.8.0] - 2026-06-28

### Added

- SmartBlocks weekly note templates - Weekly note templates now render through SmartBlocks when the SmartBlocks extension is installed and enabled.
- Dynamic weekly note prompts - SmartBlocks commands can now be used in weekly note templates for dynamic dates and other template behavior.
