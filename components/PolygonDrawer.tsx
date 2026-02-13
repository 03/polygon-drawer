"use client";

import { Canvas, useThree } from "@react-three/fiber";
import { OrbitControls, Line } from "@react-three/drei";
import { useState, useCallback, useRef, useEffect } from "react";
import * as THREE from "three";
import { useControls, folder } from "leva";

interface Point {
  x: number;
  y: number;
  z: number;
}

interface Polygon {
  points: Point[];
  id: number;
  position: { x: number; y: number; z: number };
  rotation: { x: number; y: number; z: number };
  scale: { x: number; y: number; z: number };
}

interface DrawingPlaneProps {
  clearRef: React.MutableRefObject<(() => void) | null>;
  polygons: Polygon[];
  setPolygons: React.Dispatch<React.SetStateAction<Polygon[]>>;
  selectedPolygonId: number | null;
  setSelectedPolygonId: React.Dispatch<React.SetStateAction<number | null>>;
  transformMode: "translate" | "rotate" | "scale";
}

function DrawingPlane({ clearRef, polygons, setPolygons, selectedPolygonId, setSelectedPolygonId, transformMode }: DrawingPlaneProps) {
  const { camera, raycaster, pointer, gl } = useThree();
  const [currentPoints, setCurrentPoints] = useState<Point[]>([]);
  const [highlightedPolygonId, setHighlightedPolygonId] = useState<number | null>(null);
  const polygonIdCounter = useRef(0);
  const lastClickTime = useRef(0);
  const planeRef = useRef<THREE.Mesh>(null);
  const mouseDownPos = useRef<{ x: number; y: number } | null>(null);
  const polygonMeshRefs = useRef<Map<number, THREE.Mesh>>(new Map());
  const polygonGroupRefs = useRef<Map<number, THREE.Group>>(new Map());

  // Setup clear function
  useEffect(() => {
    clearRef.current = () => {
      setCurrentPoints([]);
      setPolygons([]);
      setHighlightedPolygonId(null);
      polygonIdCounter.current = 0;
    };
  }, [clearRef, setPolygons]);

  const getIntersectionPoint = useCallback(
    (clientX: number, clientY: number) => {
      if (!planeRef.current) return null;

      const rect = gl.domElement.getBoundingClientRect();
      const x = ((clientX - rect.left) / rect.width) * 2 - 1;
      const y = -((clientY - rect.top) / rect.height) * 2 + 1;

      raycaster.setFromCamera(new THREE.Vector2(x, y), camera);
      const intersects = raycaster.intersectObject(planeRef.current);

      if (intersects.length > 0) {
        const point = intersects[0].point;
        return { x: point.x, y: point.y, z: point.z };
      }
      return null;
    },
    [camera, raycaster, gl]
  );

  const handleMouseDown = useCallback((event: MouseEvent) => {
    mouseDownPos.current = { x: event.clientX, y: event.clientY };
  }, []);

  const handleMouseUp = useCallback(
    (event: MouseEvent) => {
      if (!mouseDownPos.current) return;

      // Check if mouse moved significantly (more than 5 pixels = drag, not click)
      const deltaX = Math.abs(event.clientX - mouseDownPos.current.x);
      const deltaY = Math.abs(event.clientY - mouseDownPos.current.y);

      if (deltaX > 5 || deltaY > 5) {
        mouseDownPos.current = null;
        return; // This was a drag, not a click
      }

      // Check if clicking on an existing polygon
      const rect = gl.domElement.getBoundingClientRect();
      const x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
      const y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(new THREE.Vector2(x, y), camera);

      // Get all polygon meshes
      const polygonMeshes = Array.from(polygonMeshRefs.current.values());
      const intersects = raycaster.intersectObjects(polygonMeshes, false);

      if (intersects.length > 0) {
        // Clicked on a polygon - select it and cancel current drawing
        const clickedMesh = intersects[0].object as THREE.Mesh;
        const clickedPolygonId = Array.from(polygonMeshRefs.current.entries())
          .find(([_, mesh]) => mesh === clickedMesh)?.[0];

        if (clickedPolygonId !== undefined) {
          setSelectedPolygonId(clickedPolygonId);
          setCurrentPoints([]); // Cancel any unfinished drawing
          mouseDownPos.current = null;
          return;
        }
      }

      const currentTime = Date.now();
      const timeSinceLastClick = currentTime - lastClickTime.current;
      lastClickTime.current = currentTime;

      const point = getIntersectionPoint(event.clientX, event.clientY);
      if (!point) {
        mouseDownPos.current = null;
        return;
      }

      // Double click detection (within 300ms)
      if (timeSinceLastClick < 300 && currentPoints.length >= 3) {
        // Finish the polygon
        const newPolygon: Polygon = {
          points: [...currentPoints],
          id: polygonIdCounter.current++,
          position: { x: 0, y: 0, z: 0 },
          rotation: { x: 0, y: 0, z: 0 },
          scale: { x: 1, y: 1, z: 1 },
        };
        setPolygons((prev) => [...prev, newPolygon]);
        setHighlightedPolygonId(newPolygon.id);
        setCurrentPoints([]);

        // Remove highlight after 2 seconds
        setTimeout(() => {
          setHighlightedPolygonId(null);
        }, 2000);
      } else {
        // Single click - add point
        setCurrentPoints((prev) => [...prev, point]);
      }

      mouseDownPos.current = null;
    },
    [currentPoints, getIntersectionPoint, camera, raycaster, gl, setSelectedPolygonId]
  );

  useEffect(() => {
    const canvas = gl.domElement;
    canvas.addEventListener("mousedown", handleMouseDown);
    canvas.addEventListener("mouseup", handleMouseUp);
    return () => {
      canvas.removeEventListener("mousedown", handleMouseDown);
      canvas.removeEventListener("mouseup", handleMouseUp);
    };
  }, [handleMouseDown, handleMouseUp, gl]);

  return (
    <>
      {/* Invisible plane for raycasting */}
      <mesh ref={planeRef} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]}>
        <planeGeometry args={[20, 20]} />
        <meshBasicMaterial visible={false} />
      </mesh>

      {/* Grid helper */}
      <gridHelper args={[20, 20]} />

      {/* Draw current polygon in progress */}
      {currentPoints.length > 0 && (
        <>
          {/* Points */}
          {currentPoints.map((point, index) => (
            <mesh key={index} position={[point.x, point.y, point.z]}>
              <sphereGeometry args={[0.1, 16, 16]} />
              <meshBasicMaterial color="yellow" />
            </mesh>
          ))}

          {/* Lines connecting points */}
          {currentPoints.length > 1 && (
            <Line
              points={currentPoints.map((p) => [p.x, p.y, p.z])}
              color="yellow"
              lineWidth={2}
            />
          )}
        </>
      )}

      {/* Draw completed polygons */}
      {polygons.map((polygon) => {
        const isHighlighted = highlightedPolygonId === polygon.id;
        const isSelected = selectedPolygonId === polygon.id;
        const points = [...polygon.points, polygon.points[0]]; // Close the polygon
        const displayColor = isHighlighted ? "#00ff00" : isSelected ? "#ff00ff" : "#0088ff";

        return (
          <group
            key={polygon.id}
            ref={(group) => {
              if (group) {
                polygonGroupRefs.current.set(polygon.id, group);
              } else {
                polygonGroupRefs.current.delete(polygon.id);
              }
            }}
            position={[polygon.position.x, polygon.position.y, polygon.position.z]}
            rotation={[polygon.rotation.x, polygon.rotation.y, polygon.rotation.z]}
            scale={[polygon.scale.x, polygon.scale.y, polygon.scale.z]}
          >
            {/* Points */}
            {polygon.points.map((point, index) => (
              <mesh key={index} position={[point.x, point.y, point.z]}>
                <sphereGeometry args={[0.08, 16, 16]} />
                <meshBasicMaterial color={displayColor} />
              </mesh>
            ))}

            {/* Outline */}
            <Line
              points={points.map((p) => [p.x, p.y, p.z])}
              color={displayColor}
              lineWidth={isSelected ? 4 : isHighlighted ? 3 : 2}
            />

            {/* Filled polygon */}
            {polygon.points.length >= 3 && (
              <mesh
                ref={(mesh) => {
                  if (mesh) {
                    polygonMeshRefs.current.set(polygon.id, mesh);
                  } else {
                    polygonMeshRefs.current.delete(polygon.id);
                  }
                }}
                position={[0, 0.01, 0]}
                rotation={[-Math.PI / 2, 0, 0]}
              >
                <shapeGeometry
                  args={[
                    new THREE.Shape(
                      polygon.points.map(
                        (p) => new THREE.Vector2(p.x, -p.z)
                      )
                    ),
                  ]}
                />
                <meshBasicMaterial
                  color={displayColor}
                  opacity={isSelected ? 0.6 : isHighlighted ? 0.5 : 0.3}
                  transparent
                  side={THREE.DoubleSide}
                />
              </mesh>
            )}
          </group>
        );
      })}


    </>
  );
}

interface PolygonDrawerProps {
  clearRef: React.MutableRefObject<(() => void) | null>;
}

export default function PolygonDrawer({ clearRef }: PolygonDrawerProps) {
  const [polygons, setPolygons] = useState<Polygon[]>([]);
  const [selectedPolygonId, setSelectedPolygonId] = useState<number | null>(null);
  const [transformMode, setTransformMode] = useState<"translate" | "rotate" | "scale">("translate");

  const handleDeletePolygon = useCallback(() => {
    if (selectedPolygonId !== null) {
      setPolygons(prev => prev.filter(p => p.id !== selectedPolygonId));
      setSelectedPolygonId(null);
    }
  }, [selectedPolygonId, setPolygons, setSelectedPolygonId]);
  const polygonOptions = polygons.reduce((acc, polygon) => {
    acc[`Polygon ${polygon.id}`] = polygon.id;
    return acc;
  }, { "None": -1 } as Record<string, number>);

  // Find selected polygon
  const selectedPolygon = polygons.find(p => p.id === selectedPolygonId);

  // Leva controls
  const [controls, set] = useControls(() => ({
    selectedPolygon: {
      label: "Select Polygon",
      value: selectedPolygonId ?? -1,
      options: polygonOptions,
      onChange: (value: number) => {
        setSelectedPolygonId(value === -1 ? null : value);
      }
    },
    transformMode: {
      label: "Transform Mode",
      value: transformMode,
      options: { Translate: "translate", Rotate: "rotate", Scale: "scale" },
      onChange: (value: "translate" | "rotate" | "scale") => {
        setTransformMode(value);
      }
    },
    ...(selectedPolygon ? {
      "Transform": folder({
        position: {
          value: selectedPolygon.position,
          min: -10,
          max: 10,
          step: 0.1,
          onChange: (value: { x: number; y: number; z: number }) => {
            setPolygons(prev => prev.map(p =>
              p.id === selectedPolygonId
                ? { ...p, position: value }
                : p
            ));
          }
        },
        rotation: {
          value: selectedPolygon.rotation,
          min: -Math.PI,
          max: Math.PI,
          step: 0.01,
          onChange: (value: { x: number; y: number; z: number }) => {
            setPolygons(prev => prev.map(p =>
              p.id === selectedPolygonId
                ? { ...p, rotation: value }
                : p
            ));
          }
        },
        scale: {
          value: selectedPolygon.scale,
          min: 0.1,
          max: 5,
          step: 0.1,
          onChange: (value: { x: number; y: number; z: number }) => {
            setPolygons(prev => prev.map(p =>
              p.id === selectedPolygonId
                ? { ...p, scale: value }
                : p
            ));
          }
        }
      })
    } : {})
  }), [selectedPolygon, polygonOptions]);

  // Sync selectedPolygonId changes with leva dropdown
  useEffect(() => {
    set({ selectedPolygon: selectedPolygonId ?? -1 });
  }, [selectedPolygonId, set]);

  return (
    <Canvas
      camera={{ position: [0, 10, 10], fov: 50 }}
      style={{ width: "100vw", height: "100vh" }}
    >
      <ambientLight intensity={0.5} />
      <pointLight position={[10, 10, 10]} />
      <DrawingPlane
        clearRef={clearRef}
        polygons={polygons}
        setPolygons={setPolygons}
        selectedPolygonId={selectedPolygonId}
        setSelectedPolygonId={setSelectedPolygonId}
        transformMode={transformMode}
      />
      <OrbitControls />
    </Canvas>
  );
}
