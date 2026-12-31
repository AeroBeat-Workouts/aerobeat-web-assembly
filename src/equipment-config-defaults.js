// @ts-check
// Canonical build-default bake target for private Visual Test equipment authoring.
// Exported YAML and baked defaults use aerobeat/equipment_config version 4.

/** Complete, deeply frozen canonical equipment configuration v4. */
export const equipmentConfigDefaults = Object.freeze({
    schema: "aerobeat/equipment_config",
    version: 4,
    flow: Object.freeze({
      perHand: Object.freeze({
        left: Object.freeze({
          scale: 2,
          rotationEulerDeg: Object.freeze({
            x: 0,
            y: 90,
            z: 0
          })
        }),
        right: Object.freeze({
          scale: 2,
          rotationEulerDeg: Object.freeze({
            x: 0,
            y: 90,
            z: 0
          })
        })
      }),
      saber: Object.freeze({
        zones: Object.freeze({
          edgeTop: Object.freeze({
            headingDeg: 90,
            localRotationEulerDeg: Object.freeze({
              x: 0,
              y: 0,
              z: 0
            })
          }),
          edgeBottom: Object.freeze({
            headingDeg: -90,
            localRotationEulerDeg: Object.freeze({
              x: 0,
              y: 0,
              z: 0
            })
          }),
          edgeLeft: Object.freeze({
            headingDeg: 0,
            localRotationEulerDeg: Object.freeze({
              x: 0,
              y: 90,
              z: 0
            })
          }),
          edgeRight: Object.freeze({
            headingDeg: 0,
            localRotationEulerDeg: Object.freeze({
              x: 0,
              y: -90,
              z: 0
            })
          })
        }),
        ease: Object.freeze({
          type: "linear",
          durationMs: 1
        }),
        blendRadius: 0.5
      })
    }),
    boxing: Object.freeze({
      perHand: Object.freeze({
        left: Object.freeze({
          scale: 0.75,
          rotationEulerDeg: Object.freeze({
            x: 0,
            y: 0,
            z: 0
          })
        }),
        right: Object.freeze({
          scale: 0.75,
          rotationEulerDeg: Object.freeze({
            x: 0,
            y: 0,
            z: 0
          })
        })
      }),
      glove: Object.freeze({
        states: Object.freeze({
          straight: Object.freeze({
            rotationEulerDeg: Object.freeze({
              x: 0,
              y: 0,
              z: 0
            })
          }),
          uppercut: Object.freeze({
            rotationEulerDeg: Object.freeze({
              x: 90,
              y: 0,
              z: 0
            })
          }),
          hookL: Object.freeze({
            rotationEulerDeg: Object.freeze({
              x: 90,
              y: -90,
              z: -90
            })
          }),
          hookR: Object.freeze({
            rotationEulerDeg: Object.freeze({
              x: 90,
              y: 90,
              z: 90
            })
          }),
          guard: Object.freeze({
            rotationEulerDeg: Object.freeze({
              x: 90,
              y: -180,
              z: 0
            })
          })
        }),
        ease: Object.freeze({
          type: "easeOut",
          durationMs: 200
        }),
        upcomingBeatWindowMs: 500
      })
    })
  });
