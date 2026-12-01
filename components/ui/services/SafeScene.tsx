"use client";

import { Environment, useEnvironment, useGLTF } from "@react-three/drei";
import {
  Canvas,
  useFrame,
  useThree,
} from "@react-three/fiber";
import { Suspense, useEffect, useMemo, useRef } from "react";
import { SAFE_MODEL_URL, studioEnvironment } from "./safeSceneAssets";
import * as THREE from "three";

type SafeSceneProps = {
  activeIndex: number;
  mobile?: boolean;
};

type InternalProps = {
  activeIndex: number;
  mobile: boolean;
};

const ANIMATION_DURATION = 0.9;

// Share Drei's loader cache between the intent preload and the actual scene.
export function preloadSafeSceneAssets() {
  useGLTF.preload(SAFE_MODEL_URL);
  useEnvironment.preload(studioEnvironment);
}

function easeOutQuint(t: number) {
  return 1 - Math.pow(1 - t, 5);
}

function nearestEquivalentAngle(
  targetAngle: number,
  currentAngle: number
) {
  const fullTurn = Math.PI * 2;

  return (
    targetAngle +
    Math.round(
      (currentAngle - targetAngle) / fullTurn
    ) *
      fullTurn
  );
}

function shortestAngleDifference(
  current: number,
  target: number
) {
  const fullTurn = Math.PI * 2;

  let difference =
    ((target - current + Math.PI) % fullTurn) -
    Math.PI;

  if (difference < -Math.PI) {
    difference += fullTurn;
  }

  return difference;
}

const mobileModelPositions = [
  // Warranty service
  new THREE.Vector3(
    0,
    -0.72,
    0
  ),

  // Installation
  new THREE.Vector3(
    0,
    1.55,
    0
  ),

  // Lock recoding
  new THREE.Vector3(
    1.08,
    -1.08,
    0
  ),

  // Preventive maintenance
  new THREE.Vector3(
    -0.62,
    -1.08,
    0
  ),

  // Emergency opening
  new THREE.Vector3(
    1.05,
    -0.66,
    0
  ),

  // Consultation
  new THREE.Vector3(
    0,
    1.55,
    0
  ),
];

const mobileModelScales = [
  0.82,
  0.84,
  0.88,
  0.84,
  0.78,
  0.84,
];

function SafeModel({
  activeIndex,
  mobile,
}: InternalProps) {
  const { scene: importedScene } = useGLTF(SAFE_MODEL_URL);

  // Clone the model so animation does not modify the shared GLTF cache.
  const model = useMemo(() => {
    const copy = importedScene.clone(true);
    const door = copy.getObjectByName("Safe_Door");
    const handle = copy.getObjectByName("Safe_Handle");

    if (door && door.parent) {
      // Keep the imported hinge transform when creating the door pivot.
      const parent = door.parent;
      const pivot = new THREE.Group();
      pivot.name = "Website_Door_Hinge_Pivot";
      pivot.position.copy(door.position);
      pivot.quaternion.copy(door.quaternion);
      pivot.scale.copy(door.scale);
      parent.add(pivot);
      pivot.add(door);
      door.position.set(0, 0, 0);
      door.quaternion.identity();
      door.scale.set(1, 1, 1);

      if (handle && handle.parent) {
        const handleParent = handle.parent;
        const handlePivot = new THREE.Group();
        handlePivot.name = "Website_Handle_Pivot";
        handlePivot.position.copy(handle.position);
        handleParent.add(handlePivot);
        handlePivot.add(handle);
        handle.position.set(0, 0, 0);
      }
    }
    return copy;
  }, [importedScene]);

  const invalidate = useThree((state) => state.invalidate);
  const animationStartedAt = useRef<number | null>(null);

  const safeRef =
    useRef<THREE.Group>(null);

  const doorRef =
    useRef<THREE.Group>(null);

  const handleRef =
    useRef<THREE.Group>(null);

  const animationTime =
    useRef(ANIMATION_DURATION);

  const startSafeRotation =
    useRef(0);

  const targetSafeRotation =
    useRef(-0.2);

  // Interpolate pitch back to zero between service states.

  const startSafePitch =
    useRef(0);

  const targetSafePitch =
    useRef(0);

  const startDoorRotation =
    useRef(0);

  const targetDoorRotation =
    useRef(-Math.PI * 0.12);

  const startHandleRotation =
    useRef(0);

  const targetHandleRotation =
    useRef(0);

  const startPosition =
    useRef(
      new THREE.Vector3(
        0,
        -0.2,
        0
      )
    );

  const targetPosition =
    useRef(
      new THREE.Vector3(
        0,
        -0.2,
        0
      )
    );

  const startScale =
    useRef(
      new THREE.Vector3(
        1,
        1,
        1
      )
    );

  const targetScale =
    useRef(
      new THREE.Vector3(
        1,
        1,
        1
      )
    );

  useEffect(() => {
    doorRef.current = model.getObjectByName("Website_Door_Hinge_Pivot") as THREE.Group | null;
    handleRef.current = model.getObjectByName("Website_Handle_Pivot") as THREE.Group | null;
    if (
      !safeRef.current ||
      !doorRef.current ||
      !handleRef.current
    ) {
      return;
    }

    animationTime.current = 0;
    animationStartedAt.current = null;
    invalidate();

    startSafeRotation.current =
      safeRef.current.rotation.y;

    startSafePitch.current =
      safeRef.current.rotation.x;

    startDoorRotation.current =
      doorRef.current.rotation.y;

    startHandleRotation.current =
      handleRef.current.rotation.x;

    startPosition.current.copy(
      safeRef.current.position
    );

    startScale.current.copy(
      safeRef.current.scale
    );

    if (mobile) {
      targetPosition.current.copy(
        mobileModelPositions[
          activeIndex
        ]
      );

      const scale =
        mobileModelScales[
          activeIndex
        ];

      targetScale.current.set(
        scale,
        scale,
        scale
      );

      // Keep the model upright on mobile, including the recoding view.

      targetSafePitch.current = 0;
    } else {
      targetPosition.current.set(
        0,
        -0.2,
        0
      );

      targetScale.current.set(
        1,
        1,
        1
      );

      targetSafePitch.current = 0;
    }

    if (activeIndex === 0) {
      targetSafeRotation.current =
        nearestEquivalentAngle(
          -0.2,
          startSafeRotation.current
        );
    }

    if (activeIndex === 1) {
      targetSafeRotation.current =
        nearestEquivalentAngle(
          0.45,
          startSafeRotation.current
        );
    }

    if (activeIndex === 2) {
      targetSafeRotation.current =
        nearestEquivalentAngle(
          0.08,
          startSafeRotation.current
        );

      targetSafePitch.current = 0;
    }

    // The maintenance transition completes a full rotation and ends at the right-facing angle.

    if (activeIndex === 3) {
      if (mobile) {
        const desiredFinalOrientation =
          1.5;

        const difference =
          shortestAngleDifference(
            startSafeRotation.current,
            desiredFinalOrientation
          );

        targetSafeRotation.current =
          startSafeRotation.current +
          Math.PI * 2 +
          difference;
      } else {
        // Complete a full turn, then finish facing the right diagonal.
        const desiredFinalOrientation = 1.5;
        const difference = shortestAngleDifference(
          startSafeRotation.current,
          desiredFinalOrientation
        );
        targetSafeRotation.current =
          startSafeRotation.current + Math.PI * 2 + difference;
      }
    }

    if (activeIndex === 4) {
      const desiredFinalOrientation =
        0.25;

      const difference =
        shortestAngleDifference(
          startSafeRotation.current,
          desiredFinalOrientation
        );

      targetSafeRotation.current =
        startSafeRotation.current -
        Math.PI * 2 +
        difference;
    }

    if (activeIndex === 5) {
      targetSafeRotation.current =
        nearestEquivalentAngle(
          0.75,
          startSafeRotation.current
        );
    }

    if (activeIndex === 0) {
      targetDoorRotation.current =
        -Math.PI * 0.12;
    } else if (
      activeIndex === 4
    ) {
      targetDoorRotation.current =
        -Math.PI * 0.58;
    } else {
      targetDoorRotation.current =
        0;
    }

    // The handle is horizontal with the door open and points down when locked.
    targetHandleRotation.current =
      activeIndex === 0 || activeIndex === 4 ? 0 : -Math.PI / 2;
  }, [
    activeIndex,
    mobile,
    model,
    invalidate,
  ]);

  useFrame(() => {
    if (
      !safeRef.current ||
      !doorRef.current ||
      !handleRef.current
    ) {
      return;
    }

    if (
      animationTime.current >=
      ANIMATION_DURATION
    ) {
      return;
    }

    // Start the 0.9s clock on the first rendered frame, not after an idle period.
    const now = performance.now();
    animationStartedAt.current ??= now;
    animationTime.current = (now - animationStartedAt.current) / 1000;

    const rawProgress =
      Math.min(
        animationTime.current /
          ANIMATION_DURATION,
        1
      );

    const progress =
      easeOutQuint(
        rawProgress
      );
    if (rawProgress < 1) invalidate();

    safeRef.current.position.lerpVectors(
      startPosition.current,
      targetPosition.current,
      progress
    );

    safeRef.current.scale.lerpVectors(
      startScale.current,
      targetScale.current,
      progress
    );

    safeRef.current.rotation.y =
      THREE.MathUtils.lerp(
        startSafeRotation.current,
        targetSafeRotation.current,
        progress
      );

    safeRef.current.rotation.x =
      THREE.MathUtils.lerp(
        startSafePitch.current,
        targetSafePitch.current,
        progress
      );

    doorRef.current.rotation.y =
      THREE.MathUtils.lerp(
        startDoorRotation.current,
        targetDoorRotation.current,
        progress
      );

    handleRef.current.rotation.x =
      THREE.MathUtils.lerp(
        startHandleRotation.current,
        targetHandleRotation.current,
        progress
      );

    // Snap to the target state after interpolation finishes.

    if (rawProgress >= 1) {
      safeRef.current.position.copy(
        targetPosition.current
      );

      safeRef.current.scale.copy(
        targetScale.current
      );

      safeRef.current.rotation.y =
        targetSafeRotation.current;

      safeRef.current.rotation.x =
        targetSafePitch.current;

      doorRef.current.rotation.y =
        targetDoorRotation.current;

      handleRef.current.rotation.x =
        targetHandleRotation.current;
    }
  });

  return (
    <group ref={safeRef}>
      {/* Orient the imported model toward the camera. */}
      <group rotation={[0, Math.PI / 2, 0]} scale={1.6}>
        <primitive object={model} />
      </group>
    </group>
  );
}

function CameraRig({
  activeIndex,
  mobile,
}: InternalProps) {
  const { camera } =
    useThree();
  const invalidate = useThree((state) => state.invalidate);
  const animationStartedAt = useRef<number | null>(null);

  const animationTime =
    useRef(
      ANIMATION_DURATION
    );

  const currentLookAt =
    useRef(
      new THREE.Vector3(
        0,
        0,
        0
      )
    );

  const startPosition =
    useRef(
      new THREE.Vector3(
        5.5,
        2.1,
        6.4
      )
    );

  const targetPosition =
    useRef(
      new THREE.Vector3(
        5.5,
        2.1,
        6.4
      )
    );

  const startLookAt =
    useRef(
      new THREE.Vector3(
        0,
        0,
        0
      )
    );

  const targetLookAt =
    useRef(
      new THREE.Vector3(
        0,
        0,
        0
      )
    );

  useEffect(() => {
    animationTime.current =
      0;
    animationStartedAt.current = null;
    invalidate();

    startPosition.current.copy(
      camera.position
    );

    startLookAt.current.copy(
      currentLookAt.current
    );

    if (mobile) {
      if (activeIndex === 0) {
        targetPosition.current.set(
          6.4,
          2.2,
          7.4
        );
      }

      if (activeIndex === 1) {
        targetPosition.current.set(
          6.25,
          2.2,
          7.2
        );
      }

      if (activeIndex === 2) {
        targetPosition.current.set(
          5.8,
          1.8,
          6.3
        );
      }

      if (activeIndex === 3) {
        targetPosition.current.set(
          6.5,
          2.2,
          7.5
        );
      }

      if (activeIndex === 4) {
        targetPosition.current.set(
          7.2,
          2.35,
          8.2
        );
      }

      if (activeIndex === 5) {
        targetPosition.current.set(
          6.25,
          2.2,
          7.2
        );
      }

      // Keep the camera focused on the model origin.

      targetLookAt.current.set(
        0,
        0,
        0
      );

      return;
    }

    if (activeIndex === 2) {
      // Frame the recoding detail while keeping the front face visible
      // and avoid the abrupt crop at the left edge.
      targetPosition.current.set(5.1, 1.55, 5.1);
      targetLookAt.current.set(0.45, 0.15, 0.35);
    } else if (activeIndex === 4) {
      // The opened door extends beyond the closed-safe silhouette.
      // Widen the camera framing and aim toward the door.
      targetPosition.current.set(7.5, 2.5, 8.7);
      targetLookAt.current.set(-0.45, 0, 0);
    } else if (activeIndex === 3) {
      // Extra breathing room at the top when facing the right diagonal.
      targetPosition.current.set(6.1, 2.25, 7.1);
      targetLookAt.current.set(0, 0, 0);
    } else {
      targetPosition.current.set(
        5.5,
        2.1,
        6.4
      );

      targetLookAt.current.set(
        0,
        0,
        0
      );
    }
  }, [
    activeIndex,
    camera,
    mobile,
    invalidate,
  ]);

  useFrame(() => {
    if (
      animationTime.current >=
      ANIMATION_DURATION
    ) {
      return;
    }

    // Start the 0.9s clock on the first rendered frame, not after an idle period.
    const now = performance.now();
    animationStartedAt.current ??= now;
    animationTime.current = (now - animationStartedAt.current) / 1000;

    const rawProgress =
      Math.min(
        animationTime.current /
          ANIMATION_DURATION,
        1
      );

    const progress =
      easeOutQuint(
        rawProgress
      );
    if (rawProgress < 1) invalidate();

    camera.position.lerpVectors(
      startPosition.current,
      targetPosition.current,
      progress
    );

    currentLookAt.current.lerpVectors(
      startLookAt.current,
      targetLookAt.current,
      progress
    );

    camera.lookAt(
      currentLookAt.current
    );

    if (rawProgress >= 1) {
      camera.position.copy(
        targetPosition.current
      );

      currentLookAt.current.copy(
        targetLookAt.current
      );

      camera.lookAt(
        currentLookAt.current
      );
    }
  });

  return null;
}

export default function SafeScene({
  activeIndex,
  mobile = false,
}: SafeSceneProps) {
  return (
    <div className="h-full w-full">
      <Canvas
        frameloop="demand"
        camera={{
          position: [
            5.5,
            2.1,
            6.4,
          ],
          fov: 38,
        }}
        gl={{
          alpha: true,
          antialias: true,
        }}
        style={{
          background:
            "transparent",
        }}
      >
        <ambientLight
          intensity={0.28}
        />

        <directionalLight
          position={[
            5,
            7,
            6,
          ]}
          intensity={1.35}
        />

        <directionalLight
          position={[
            -4,
            3,
            2,
          ]}
          intensity={0.25}
        />

        <pointLight
          position={[
            0,
            1,
            4,
          ]}
          intensity={0.15}
        />

        <Suspense fallback={null}>
        <CameraRig
          activeIndex={
            activeIndex
          }
          mobile={mobile}
        />

        <SafeModel
          activeIndex={
            activeIndex
          }
          mobile={mobile}
        />

        <Environment
          {...studioEnvironment}
          environmentIntensity={0.22}
        />
        </Suspense>
      </Canvas>
    </div>
  );
}