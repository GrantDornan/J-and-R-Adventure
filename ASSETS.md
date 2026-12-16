# Character asset inventory

The two original, textured Meshy exports provide both character models. Scenery, sky, audio, and interface marks are created in code. Three.js supplies rendering and GLB playback under the MIT license.

## Josephine

`public/assets/characters/josephine/animated-adventurer.glb` contains 17,706,288 bytes and one skinned mesh.

The scene root is `SmartRigArmature`. Its children are the skinned `Mesh_0` and `mixamorig:Hips`, which leads the 52-joint Mixamo hierarchy. The material embeds base color, normal, and metallic-roughness PNGs. Exported mesh height is 1.90 units and the game scales it to approximately 1.42 m.

Both models face local +Z. The game aligns the lowest point of each idle pose close to the ground before applying contact shadows.

| Embedded clip | Seconds |
| --- | ---: |
| `Running` | 0.633 |
| `Walking` | 1.033 |
| `Backflip_Jump` | 4.100 |
| `Cardio_Dance` | 4.300 |
| `Confident_Strut` | 2.667 |
| `FunnyDancing_01` | 7.733 |
| `Happy_jump_f` | 9.833 |
| `Idle_7` | 8.733 |
| `Jump_Over_Obstacle_2_inplace` | 0.867 |
| `RunFast` | 0.467 |
| `Run_03` | 0.800 |
| `Run_and_Leap_inplace` | 2.667 |
| `Victory_Fist_Pump` | 1.500 |
| `Walking_Woman` | 0.967 |
| `Wave_One_Hand` | 4.100 |
| `air_squat` | 1.867 |
| `jumping_jacks` | 1.100 |
| `push_up_to_idle` | 3.067 |
| `ymca_dance` | 4.500 |

## Ramona

`public/assets/characters/ramona/animated-ramona.glb` contains 17,825,616 bytes and one skinned mesh.

The scene contains an unnamed skinned mesh and `purebind_armature` as siblings. The armature leads into `spine_01` and the 40-joint spine, legs, head, and tail hierarchy. The material embeds base color, normal, and metallic-roughness PNGs. Exported mesh height is 0.75 units and the game scales it to approximately 1.04 m.

Both models face local +Z. The game aligns the lowest point of each idle pose close to the ground before applying contact shadows.

| Embedded clip | Seconds |
| --- | ---: |
| `dog_beifumo` | 6.667 |
| `dog_chigouliang` | 4.167 |
| `dog_dog_over` | 3.000 |
| `dog_dog_petting` | 6.667 |
| `dog_dog_squat` | 6.333 |
| `dog_idle` | 1.600 |
| `dog_idle1` | 7.000 |
| `dog_run` | 0.367 |
| `dog_walk` | 0.667 |
| `dog_yaoweiba` | 1.600 |
| `fawn_run02` | 0.700 |
| `fawn_walk01` | 1.200 |
| `fox_mon_xiaohuli_01_walk` | 1.267 |
| `horse_Jump_Walk` | 0.800 |
| `horse_Walk_Back_Left` | 1.200 |
| `leopard_idle1` | 9.433 |
| `rabbit_ANIM_Rabbit_IdleAlertBreathe` | 0.667 |
| `wolf_dead` | 1.267 |
| `wolf_idle1` | 5.000 |

