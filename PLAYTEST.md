# Playtest checklist

Run through the general checks and the section for any room you changed. Serve locally (`python3 -m http.server 8000`) and keep the browser console open; there should be no errors.

## General
- [ ] Title screen shows; Space starts; N starts a new game when a save exists.
- [ ] Refreshing mid-game returns to the title. Once there are 2+ rooms, refreshing in room 2 or later offers "continue (room N)" and "Press N for a new game".
- [ ] Text is crisp; pixels are sharp; the page doesn't scroll when using arrow keys or Space.
- [ ] Losing all hearts shows "Try again" and restarts the current room at full health.
- [ ] Finishing the last room shows the victory screen; Space starts over from room 1.

## Touch (phone or tablet; real device, not just browser emulation)
- [ ] The D-pad and Attack/Talk buttons appear on their own. On a laptop they don't.
- [ ] Turning the device works both ways: landscape has the D-pad and buttons beside the game, portrait has the game on top.
- [ ] Title says "Tap Attack to start"; Attack starts, Talk moves the dialogue along.
- [ ] Sliding a thumb around the D-pad changes direction without lifting, and diagonals work.
- [ ] Holding a direction and tapping Attack at the same time swings while moving.
- [ ] A Swap button appears once Lucy has two or more weapons (not before), and cycles them.
- [ ] Tapping or holding never scrolls, zooms, selects text or pops up a menu.
- [ ] Switching to another app mid-walk and back: Lucy isn't stuck walking.

## Room 1: Lantern Waste
- [ ] Lucy's intro line plays on entry (and not again after a retry).
- [ ] Lucy starts below the wardrobe, facing down.
- [ ] Walk to all four corners of the map: the view scrolls smoothly, stops at the map edges, never shows past them, and nothing draws over the HUD.
- [ ] No walking through trees, rocks or Mr. Tumnus, and no getting stuck on corners.
- [ ] Mr. Tumnus faces Lucy when she's near; E next to him plays his warning.
- [ ] Five wolves wander, chase when close, take 2 hits, sometimes drop a heart.
- [ ] Touching a wolf costs half a heart with knockback and a short flicker.
- [ ] After all wolves are gone, Tumnus thanks Lucy and the key appears in the HUD.
- [ ] Touching the gate without the key does nothing; with the key it opens and the room ends.

## Weapons
- [ ] Lucy starts with the dagger (HUD shows its icon): short reach, quick swings.
- [ ] The sword lies on the path (along row 10, near the first bend). Walking onto it equips it, the HUD icon changes, and it reaches further; one hit per wolf.
- [ ] The bow is in the top-right nook (enter from the left, through the gap in the trees). Picking it up equips it. Space fires an arrow that flies in the facing direction, stops at trees and rocks, and hits a wolf once.
- [ ] Q (or the Swap button) cycles dagger, sword and bow, and the HUD icon follows.
- [ ] Losing all hearts after picking something up puts it back: after "Try again" the sword and bow are lying where they were, and Lucy has only what she entered the room with.
- [ ] Refreshing and choosing continue keeps the weapons found in earlier rooms. (Not testable yet: needs 2 or more rooms.)
