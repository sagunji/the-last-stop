# The Last Stop

[**Play in your browser**](https://sagunji.github.io/the-last-stop/) · [Download for offline play](https://github.com/sagunji/the-last-stop/raw/refs/heads/main/docs/index.html) · [Puzzle guide](GUIDE.md)

Pip waves at every passing train. This morning, Arthur waves back. Join the tiny railway robot, the station master and a clockwork robin on a journey from Larch Station’s autumn platform to a snowbound clock tower.

## Three moments to try

| [Good Morning, Larch](https://sagunji.github.io/the-last-stop/) | [First Snow](https://sagunji.github.io/the-last-stop/#snow) | [Inside the Clock](https://sagunji.github.io/the-last-stop/#clock) |
| --- | --- | --- |
| [![Pip and Arthur waving on the platform](Good%20Morning%20Larch.jpg)](https://sagunji.github.io/the-last-stop/) | [![Robin above two uneven trays of parcels](images/parcel-lift.jpg)](https://sagunji.github.io/the-last-stop/#snow) | [![Pip watching the brass pendulum swing through a ring](images/pendulum.jpg)](https://sagunji.github.io/the-last-stop/#clock) |
| Press **F** beside Arthur. Watch Pip’s eyes curl into a smile as Arthur lifts his hand to answer. | At the Parcel Lift, press **Space** to switch perches. Robin adds one unit of weight to the side he lands on. | In The First Tick, click when the ring turns green. Each catch lights a lamp and speeds up the pendulum. |

Use a desktop browser with WebGL 2. Move with **WASD** or the **arrow keys**, jump with **Space** and interact with **F**. Press **Esc** to jump straight to a puzzle or **R** to retry.

## From Blender to Three.js

Pip’s model, wave and eye shapes come from our animated short *The Last Wave*. Try waving while running. [Pip’s animation](src/art.js) blends the film’s wave into his upper body while the distance he travels sets [his stride](src/motion.js).

Jump beside [Arthur](src/arthur.js) when he crouches for a boost. Watch Pip’s antenna spring back on landing and his scarf settle a moment later.

Look closely at the [parcel lift](src/winter-art.js) as [Robin](src/rain-art.js) changes sides. The beam tilts under the extra weight, but each tray rotates back by the same angle to keep the parcels level.

[Build and test locally](GUIDE.md#development) · [Export the Blender models](GUIDE.md#art)
