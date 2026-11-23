# Playtest checklist

Run through the general checks and the section for any room you changed. Serve locally (`python3 -m http.server 8000`) and keep the browser console open; there should be no errors.

## General
- [ ] Title screen shows; Space starts; N starts a new game when a save exists.
- [ ] Refreshing mid-game returns to the title. Once there are 2+ rooms, refreshing in room 2 or later offers "continue (room N)" and "Press N for a new game".
- [ ] Text is crisp; pixels are sharp; the page doesn't scroll when using arrow keys or Space.
- [ ] Losing all hearts shows "Ouch! Try again..." and restarts the current room at full health.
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
- [ ] Mr. Tumnus faces Lucy when she's near; E next to him warns about Maugrim and mentions the sword on the path.
- [ ] Five wolves wander, chase when close, take 2 hits, sometimes drop a heart.
- [ ] Touching a wolf costs half a heart with knockback and a short flicker.
- [ ] Clearing all the wolves gives nothing: no key, and Tumnus says the same thing.
- [ ] Maugrim sleeps by the gate (bottom-right) until Lucy gets close. When he wakes, a health bar with his name appears under the HUD.
- [ ] Hitting a sleeping Maugrim wakes him too, and the bar appears.
- [ ] He stalks Lucy, then shakes for a moment, then charges in a straight line. Touching him costs a full heart.
- [ ] Charging into a tree or rock stuns him: stars circle his head and he stays put for about a second. This is the time to hit him.
- [ ] Each hit makes him flash, and the bar shrinks. He is not knocked back.
- [ ] Below half health the wind-up is shorter and the charge faster.
- [ ] When beaten he runs off, fading away. Only then Lucy says "Maugrim ran away! And he dropped a key..." and a key lies where he stood. Tumnus's line changes.
- [ ] Walking onto the key picks it up (key shows in the HUD). No contact damage from him while he flees.
- [ ] Beat Maugrim right next to the gate and walk straight through: he still finishes running off and Lucy's line still shows.
- [ ] Touching the gate without the key does nothing; with the key it opens and the room ends.
- [ ] Losing all hearts shows "Ouch! Try again..." and restarts the room: Maugrim is back asleep at full health, and Lucy has only the weapons she entered with.

## Weapons
- [ ] Lucy starts with the dagger (HUD shows its icon): short reach, quick swings.
- [ ] The sword lies on the path (along row 10, near the first bend). Walking onto it equips it, the HUD icon changes, and it reaches further; one hit per wolf.
- [ ] The bow is in the top-right nook (enter from the left, through the gap in the trees). Picking it up equips it. Space fires an arrow that flies in the facing direction, stops at trees and rocks, and hits a wolf once.
- [ ] Q (or the Swap button) cycles dagger, sword and bow, and the HUD icon follows.
- [ ] Losing all hearts after picking something up puts it back: after "Try again" the sword and bow are lying where they were, and Lucy has only what she entered the room with.
- [ ] Refreshing and choosing continue keeps the weapons found in earlier rooms. (Not testable yet: needs 2 or more rooms.)
