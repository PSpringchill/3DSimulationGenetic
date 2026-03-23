import pandas as pd
import matplotlib.pyplot as plt
import numpy as np

def view_3d_point_cloud(file_path):
    # 1. Load data
    try:
        df = pd.read_csv(file_path)
        df.columns = [c.lower() for c in df.columns]
    except Exception as e:
        print(f"Error loading CSV: {e}")
        return

    # 2. Filter data: Let's remove any outliers 
    # (Sometimes rays hit 'sky' geometry at Y=3000)
    # We only want the track layers which are usually between Y=0 and Y=200
    df = df[df['y'] < 500] 

    # 3. Setup the 3D Plot
    fig = plt.figure(figsize=(14, 10))
    ax = fig.add_subplot(111, projection='3d')

    # 4. Scatter Plot (Point Cloud)
    # s=1 makes the points tiny so the track looks sharp
    # c=df['y'] colors the map based on elevation
    img = ax.scatter(df['x'], df['z'], df['y'], 
                     c=df['y'], 
                     cmap='plasma', 
                     s=1, 
                     alpha=0.7, 
                     antialiased=True)

    # 5. Add UI Elements
    fig.colorbar(img, ax=ax, label='Elevation (Y)', shrink=0.5)
    ax.set_title('Animal Crossing Track: 3D Corrosion Point Cloud', fontsize=15)
    ax.set_xlabel('X - Width')
    ax.set_ylabel('Z - Length')
    ax.set_zlabel('Y - Height')

    # 6. CRITICAL: Scale the axes equally
    # This ensures the track isn't squashed or stretched
    max_dim = np.max([
        df['x'].max() - df['x'].min(),
        df['z'].max() - df['z'].min(),
        df['y'].max() - df['y'].min()
    ])
    
    mid_x = (df['x'].max() + df['x'].min()) * 0.5
    mid_y = (df['y'].max() + df['y'].min()) * 0.5
    mid_z = (df['z'].max() + df['z'].min()) * 0.5
    
    ax.set_xlim(mid_x - max_dim/2, mid_x + max_dim/2)
    ax.set_ylim(mid_z - max_dim/2, mid_z + max_dim/2)
    ax.set_zlim(mid_y - max_dim/2, mid_y + max_dim/2)

    # Set a good starting angle to see the bridge layers
    ax.view_init(elev=25, azim=45)

    print("Opening 3D Viewer... You can click and drag to rotate the map.")
    plt.tight_layout()
    plt.show()

if __name__ == "__main__":
    view_3d_point_cloud('corrosion_data.csv')