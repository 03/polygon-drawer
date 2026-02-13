# Polygon Drawer

A Next.js application that uses React Three Fiber and Three.js to draw polygons in 3D space.

## Features

- **Single Click**: Add points to create a polygon
- **Double Click**: Finish and complete the current polygon
- **Highlighting**: Newly completed polygons are highlighted in green for 2 seconds
- **Multiple Polygons**: Draw multiple polygons in the same scene
- **3D Navigation**: Use mouse to orbit, zoom, and pan around the scene
- **Polygon Management**: Control panel (Leva) to view all polygons and edit their properties
- **Transform Controls**: Adjust position (X, Y, Z) and rotation (X, Y, Z) of selected polygons
- **Clear Canvas**: Button to remove all polygons and start fresh

## Getting Started

1. Install dependencies:
```bash
npm install
```

2. Run the development server:
```bash
npm run dev
```

3. Open [http://localhost:3000](http://localhost:3000) in your browser

## How to Use

### Drawing Polygons
1. Single-click anywhere on the grid to add points
2. Continue clicking to add more points (minimum 3 points required)
3. Double-click to finish the polygon
4. The completed polygon will be highlighted in green briefly
5. Start clicking again to create a new polygon

### Selecting & Managing Polygons
1. **Click on any polygon** to select it directly
   - Clicking on a polygon will cancel any unfinished drawing
   - The selected polygon will be highlighted in magenta
2. Alternatively, use the Leva control panel (top-right corner) dropdown to select a polygon
3. Adjust position and rotation using the sliders:
   - **Position X/Y/Z**: Move the polygon in 3D space
   - **Rotation X/Y/Z**: Rotate the polygon around each axis
4. Click "Clear Canvas" button to remove all polygons

## Controls

- **Left Mouse Button**:
  - Click on empty space: Add points to polygon
  - Click on existing polygon: Select that polygon
  - Drag: Rotate camera
- **Right Mouse Button**: Pan camera
- **Scroll Wheel**: Zoom in/out
- **Double Click**: Finish polygon (requires at least 3 points)

## Technologies

- Next.js 16
- React 19
- Three.js
- React Three Fiber
- React Three Drei
- Leva (GUI Controls)
- TypeScript
