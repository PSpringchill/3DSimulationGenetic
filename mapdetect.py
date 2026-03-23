import trimesh
import numpy as np
import os
import csv
import sys

class TrackScanner:
    def __init__(self, glb_path):
        if not os.path.exists(glb_path):
            raise FileNotFoundError(f"File not found: {glb_path}")
            
        print(f"--- Loading 3D Model: {glb_path} ---")
        self.scene = trimesh.load(glb_path)
        
        # Define keywords for surfaces that trigger "Corrosion" (Pink Line)
        self.danger_keywords = ['sand', 'grass', 'dirt', 'soil', 'flower', 'leaf', 'sakura', 'rock']
        self.safe_keywords = ['road', 'bridge', 'pavement', 'asphalt', 'start', 'concrete']

    def get_corrosion_at(self, x, z):
        """
        Scans all geometry layers at (x, z) and returns corrosion data.
        """
        ray_origin = np.array([[x, 4000, z]])
        ray_direction = np.array([[0, -1, 0]])
        hits = []

        # We iterate through each mesh object in the scene
        # This is the most reliable way to get Material Names and avoid AttributeErrors
        for name, mesh in self.scene.geometry.items():
            # Check for intersection on THIS specific piece of the map
            # intersects_id returns (index_tri, index_ray) for a Mesh
            result = mesh.ray.intersects_id(ray_origin, ray_direction)
            
            # Handle different trimesh return versions (2 or 3 values)
            index_tri = result[0]
            if len(index_tri) == 0:
                continue

            # Identify the surface
            mat_name = "unknown"
            if hasattr(mesh.visual, 'material') and hasattr(mesh.visual.material, 'name'):
                mat_name = str(mesh.visual.material.name).lower()
            
            identity = mat_name if mat_name != "none" else name.lower()

            # Filter Logic
            is_corrosion = any(k in identity for k in self.danger_keywords)
            is_safe = any(k in identity for k in self.safe_keywords)

            # If it's a danger material OR an unknown non-road material, mark it
            if is_corrosion or (not is_safe and identity != "unknown"):
                # Get the exact Y height
                locations, _, _ = mesh.ray.intersects_location(ray_origin, ray_direction)
                if len(locations) > 0:
                    hits.append({
                        "x": round(x, 2),
                        "y": round(locations[0][1], 2),
                        "z": round(z, 2),
                        "material": identity
                    })
        
        # Return the top-most layer hit
        if hits:
            return max(hits, key=lambda p: p['y'])
        return None

def run_scan(input_path, output_csv, density=100):
    scanner = TrackScanner(input_path)
    bounds = scanner.scene.bounds
    
    x_range = np.linspace(bounds[0][0], bounds[1][0], density)
    z_range = np.linspace(bounds[0][2], bounds[1][2], density)
    
    print(f"Scanning {density}x{density} grid for layers...")
    corrosion_data = []

    for x in x_range:
        for z in z_range:
            hit = scanner.get_corrosion_at(x, z)
            if hit:
                corrosion_data.append(hit)

    with open(output_csv, 'w', newline='') as f:
        writer = csv.DictWriter(f, fieldnames=["x", "y", "z", "material"])
        writer.writeheader()
        writer.writerows(corrosion_data)
        
    print(f"--- COMPLETE ---")
    print(f"Found {len(corrosion_data)} points. CSV saved to {output_csv}")

if __name__ == "__main__":
    GLB_FILE = "models/spring.glb"
    OUTPUT_CSV = "spring.csv"
    DENSITY = 100

    if len(sys.argv) > 1:
        GLB_FILE = sys.argv[1]
    if len(sys.argv) > 2:
        OUTPUT_CSV = sys.argv[2]
    if len(sys.argv) > 3:
        DENSITY = int(sys.argv[3])

    run_scan(GLB_FILE, OUTPUT_CSV, density=DENSITY)