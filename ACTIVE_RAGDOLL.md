# Active Ragdoll

Research notes. How NPCs could stand, walk, stumble, and recover through physics instead of animation clips, like GTA IV (Euphoria).

Euphoria's internals were never published. The recipe below comes from the open research: SIMBICON (2007), Generalized Biped Walking Control (2010), and capture-point push recovery from robotics.

## Pieces

### 1. PD joints

Each joint applies torque toward a target angle:

```
τ = kp·(target − angle) − kd·angularVelocity
```

- Low gains: loose, floppy. High gains: stiff.
- Apply equal and opposite torque on parent and child.

### 2. Torso in world space

The torso is held upright in world space, not relative to the pelvis. The stance hip supplies the torque:

```
τ_stanceHip = −τ_torso − τ_swingHip
```

This is what stops the body flopping over.

### 3. Balance by foot placement

Balance comes from where the next foot lands. SIMBICON shifts the swing hip target from the center of mass (COM):

```
θ = θ0 + cd·d + cv·v
```

- `d`: horizontal distance from stance ankle to COM
- `v`: COM velocity
- Applied front/back and side to side.

GBWC replaces this with an inverted pendulum model that predicts where the foot must land.

### 4. Push recovery (capture point)

The capture point is where the foot must land to come to a stop:

```
capture = com + v·√(h/g)
```

- Inside the support area: recover in place (ankle and hip strategy).
- Outside: step there. Still outside: step again. That's the stagger.
- No reachable step: fall. A real outcome. Arms brace.

### 5. Gravity compensation (GBWC)

Torques along the stance leg so the controller doesn't fight gravity, letting gains stay low and soft:

```
τ_j = (p_com − p_j) × F
```

For each joint j from the stance ankle up to the hip. `F` is the force wanted on the COM. The same trick adds a gentle push toward a target walking speed.

### 6. Behaviors on top

Flailing, bracing toward a fall, looking at a threat, grabbing nearby objects. Each one only changes targets and gains. Physics does the rest.

## Walking state machine

SIMBICON uses 4 states, 2 per step, mirrored left and right:

```
 ┌─► 0: LEFT stance, RIGHT lifts ──(after ~0.3s)──► 1: LEFT stance, RIGHT reaches ─┐
 │                                                                                 │
 │                                                       (right foot touches ground)
 │                                                                                 ▼
 └── 3: RIGHT stance, LEFT reaches ◄──(after ~0.3s)── 2: RIGHT stance, LEFT lifts ◄┘
     (left foot touches ground) ──► back to 0
```

- **Stance leg** holds the body up. **Swing leg** moves forward.
- **Lift** is timed: swing hip and knee flex, the foot comes up.
- **Reach** ends on foot contact, not a timer, so uneven ground and shoves are handled for free.

### Targets per state

| | Lift | Reach |
|---|---|---|
| swing hip | forward ~0.5 rad | forward ~-0.1 rad |
| swing knee | bent ~-1.1 | nearly straight ~-0.05 |
| swing ankle | slightly up | flat |
| stance knee | slightly bent | slightly bent |
| torso (world) | slight forward lean | same |

Arms, neck, and head hold a pose, or swing opposite the legs for looks.

### Every physics step

- Swing hip target gets the balance feedback (piece 3).
- Stance hip gets whatever torque keeps the torso at its world-space angle (piece 2).

The state machine sets the gait's style. The feedback keeps it upright.

### Control

- **Speed:** torso lean and `θ0`. More lean, faster walk.
- **Direction:** rotate the heading the stance hip turns the pelvis toward.
- **Stop:** lower target speed until steps settle in place. Slow with both feet down: switch to a STAND state running standing balance.
- **Shove:** nothing special. The push changes `d` and `v`, the next foot lands farther out. That's the stagger.

### GBWC variant

- A phase from 0 to 1 per step, driven by time, instead of discrete states.
- The swing foot follows smooth curves toward a landing spot from the inverted pendulum model. Leg IK places it.
- Less tuning, works across body proportions.

## Fit with this project

- The box body ([src/npc/body.ts](src/npc/body.ts)) already has the right joints. Each part becomes a Rapier rigid body. Spherical joints for most, revolute (hinge) for knees and elbows.
- Rapier's JS joint motors mainly cover single-axis joints. Simplest route: compute PD torques ourselves each physics step and apply them.
- Fits "physics resolves outcomes". Shoves, effort, and fatigue (R2a) plug in directly. Fatigue could lower gains, so a tired NPC stumbles more easily.
- Main risk: tuning time. Start with SIMBICON's 4 states (easy to debug), move to GBWC foot placement if tuning gets painful.

## Path

1. Passive ragdoll from the body. Check joints and joint limits.
2. PD control holding a standing pose, plus gravity compensation.
3. Standing balance (ankle and hip strategy). Test with shoves.
4. Capture-point stepping. Gives stagger and recovery.
5. Walking state machine.

Steps 1 to 4 are enough for "shove it and it stumbles".

## Sources

- [SIMBICON paper](https://www.cs.ubc.ca/~van/papers/2007-siggraph-simbicon.pdf) and [project page](https://cs.ubc.ca/~van/papers/Simbicon.htm)
- [Yin: biped controller chapter](https://www2.cs.sfu.ca/~kkyin/papers/BipedController.pdf)
- [Generalized Biped Walking Control](https://www.cs.ubc.ca/~van/papers/2010-TOG-gbwc/paper.pdf) and [project page](https://www.cs.ubc.ca/~van/papers/2010-TOG-gbwc)
- [Capture point push recovery](https://arxiv.org/pdf/1710.10598.pdf)
- [Missura & Behnke, push recovery](https://www.ais.uni-bonn.de/papers/IJHR_2020_Missura.pdf)
- [Euphoria (Wikipedia)](https://en.wikipedia.org/wiki/Euphoria_(software))
