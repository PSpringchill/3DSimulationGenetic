import pandas as pd
import matplotlib.pyplot as plt
import numpy as np
import sys

def view_data(file_path):
    print(f"--- Loading: {file_path} ---")
    try:
        df = pd.read_csv(file_path)
        # Normalize column names to lowercase to avoid errors
        df.columns = [c.lower() for c in df.columns]
    except Exception as e:
        print(f"Error: Could not read file. {e}")
        return

    print(f"Columns found: {list(df.columns)}")

    # 1. Filter data (The 'Precision' scanner only saves hits, so no filter is needed)
    # If a 'status' column exists, we filter by it. If not, we use all points.
    if 'status' in df.columns:
        plot_df = df[df['status'].str.contains('CORROSION', case=False, na=False)]
    else:
        plot_df = df

    if plot_df.empty:
        print("No corrosion data points found in this file.")
        return

    # 2. Setup 3D Figure
    fig = plt.figure(figsize=(14, 10))
    ax = fig.add_subplot(111, projection='3d')

    # 3. Scatter Plot
    # We use 'y' for the color (Elevation)
    # s=2 makes the points small and sharp
    p = ax.scatter(plot_df['x'], plot_df['z'], plot_df['y'], 
                   c=plot_df['y'], 
                   cmap='magma', 
                   s=2, 
                   alpha=0.7)

    # 4. Add Colorbar for Elevation
    cb = fig.colorbar(p, ax=ax, shrink=0.5, pad=0.1)
    cb.set_label('Height (Y Layer)')

    # 5. Labels
    ax.set_title('Animal Crossing Track: 3D Point Cloud', fontsize=16)
    ax.set_xlabel('X (Width)')
    ax.set_ylabel('Z (Length)')
    ax.set_zlabel('Y (Height)')

    # 6. Force Proportional Scaling (Fixes the 'Spaghetti' / Stretched look)
    max_range = np.array([
        plot_df['x'].max() - plot_df['x'].min(), 
        plot_df['z'].max() - plot_df['z'].min(), 
        plot_df['y'].max() - plot_df['y'].min()
    ]).max() / 2.0

    mid_x = (plot_df['x'].max() + plot_df['x'].min()) * 0.5
    mid_z = (plot_df['z'].max() + plot_df['z'].min()) * 0.5
    mid_y = (plot_df['y'].max() + plot_df['y'].min()) * 0.5

    ax.set_xlim(mid_x - max_range, mid_x + max_range)
    ax.set_ylim(mid_z - max_range, mid_z + max_range)
    ax.set_zlim(mid_y - max_range, mid_y + max_range)

    # Set initial camera angle
    ax.view_init(elev=30, azim=45)

    print("Success! Opening 3D Window. Click and drag to rotate the map.")
    plt.tight_layout()
    plt.show()

if __name__ == "__main__":
    # Default to the simpletrack export; allow override via CLI.
    file_path = 'mountain.csv'
    if len(sys.argv) > 1:
        file_path = sys.argv[1]
    view_data(file_path)