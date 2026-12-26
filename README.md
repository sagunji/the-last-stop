# The Last Stop

[**Play in your browser**](https://sagunji.github.io/the-last-stop/) · [Download for offline play](https://github.com/sagunji/the-last-stop/raw/refs/heads/main/docs/index.html) · [Puzzle guide](GUIDE.md)

Pip waves at every passing train. This morning, Arthur waves back. Join the tiny railway robot, the station master and a clockwork robin on a journey from Larch Station’s autumn platform to a snowbound clock tower and back for the last train.

## Three moments to try

| [Good Morning, Larch](https://sagunji.github.io/the-last-stop/) | [Catch That Cap](https://sagunji.github.io/the-last-stop/#garden) | [First Snow](https://sagunji.github.io/the-last-stop/#snow) |
| --- | --- | --- |
| [![Pip smiles and waves. Arthur waves back.](images/morning-wave.gif)](https://sagunji.github.io/the-last-stop/) | [![Arthur catches Pip as his cap floats back onto his head.](images/catch-that-cap.gif)](https://sagunji.github.io/the-last-stop/#garden) | [![Robin lands on Arthur’s cap as Pip and Arthur wave under the northern lights.](images/northern-lights.gif)](https://sagunji.github.io/the-last-stop/#snow) |
| Press **F** beside Arthur. Watch Pip’s eyes curl into a smile as Arthur waves back. | At the oak, press **F** to pick up Arthur’s cap, then **Space** to leap into his hands. | Trace the stars in **A Sky for Three**. Once Robin settles on Arthur’s cap, press **F** to wave together. |

Use a desktop browser with WebGL 2. Move with **WASD** or the **arrow keys**, jump with **Space** and interact with **F**. Press **Esc** to jump straight to a puzzle or **R** to retry. To [play the finale](https://sagunji.github.io/the-last-stop/#last-train), choose **Esc → Last train from Larch**.

## From Blender to Three.js

Pip’s model, wave and eye shapes come from our animated short *The Last Wave*. Try waving while running. [Pip’s animation](src/art.js) blends the film’s wave into his upper body while the distance he travels sets [his stride](src/motion.js).

Jump beside [Arthur](src/arthur.js) when he crouches for a boost. Watch Pip’s antenna spring back on landing and his scarf settle a moment later.

Look closely at the [parcel lift](src/winter-art.js) as [Robin](src/rain-art.js) changes sides. The beam tilts under the extra weight, but each tray rotates back by the same angle to keep the parcels level.

[Build and test locally](GUIDE.md#development) · [Export the Blender models](GUIDE.md#art)
