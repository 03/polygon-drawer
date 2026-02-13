"use client";

import PolygonDrawer from "@/components/PolygonDrawer";
import { useRef } from "react";

export default function Home() {
  const clearRef = useRef<(() => void) | null>(null);

  const handleClear = () => {
    if (clearRef.current) {
      clearRef.current();
    }
  };

  return (
    <>
      <div className="instructions">
        <h2>Polygon Drawer</h2>
        <p>Single click to add points</p>
        <p>Double click to finish polygon</p>
      </div>
      <button className="clear-button" onClick={handleClear}>
        Clear Canvas
      </button>
      <PolygonDrawer clearRef={clearRef} />
    </>
  );
}
