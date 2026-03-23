#!/bin/bash

# Deployment script for the 3D World Simulation

echo "🚀 Deploying 3D World Simulation..."

# Check if we're in the right directory
if [ ! -f "ga-sim.html" ]; then
    echo "❌ Error: ga-sim.html not found. Make sure you're in the project root."
    exit 1
fi

# Create deployment directory
DEPLOY_DIR="deploy"
if [ -d "$DEPLOY_DIR" ]; then
    rm -rf "$DEPLOY_DIR"
fi
mkdir "$DEPLOY_DIR"

# Copy essential files
echo "📁 Copying files..."
cp -r *.html "$DEPLOY_DIR/"
cp -r *.css "$DEPLOY_DIR/"
cp -r *.js "$DEPLOY_DIR/"
cp -r models "$DEPLOY_DIR/"
cp -r *.csv "$DEPLOY_DIR/"
cp README.md "$DEPLOY_DIR/"

# Create a simple index for navigation
cat > "$DEPLOY_DIR/index.html" << 'EOF'
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>3D World Simulation</title>
    <style>
        body { font-family: Arial, sans-serif; max-width: 800px; margin: 0 auto; padding: 20px; }
        .app-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(300px, 1fr)); gap: 20px; margin-top: 20px; }
        .app-card { border: 1px solid #ddd; border-radius: 8px; padding: 20px; text-decoration: none; color: inherit; transition: transform 0.2s; }
        .app-card:hover { transform: translateY(-2px); box-shadow: 0 4px 12px rgba(0,0,0,0.1); }
        .app-card h3 { margin: 0 0 10px 0; color: #2c3e50; }
        .app-card p { margin: 0; color: #666; font-size: 14px; }
        .featured { border-left: 4px solid #3498db; }
    </style>
</head>
<body>
    <h1>🌍 3D World Simulation</h1>
    <p>A collection of interactive 3D simulations and tools built with Three.js.</p>
    
    <div class="app-grid">
        <a href="ga-sim.html" class="app-card featured">
            <h3>🚗 GA Car Simulation</h3>
            <p>Neuroevolution-driven autonomous navigation on 3D digital twins with real-time hazard detection.</p>
        </a>
        
        <a href="index.html" class="app-card">
            <h3>🎮 3D World Explorer</h3>
            <p>First-person exploration of procedurally generated terrain with physics simulation.</p>
        </a>
        
        <a href="maptools2.html" class="app-card">
            <h3>🔍 Corrosion Detection Tool</h3>
            <p>Interactive 3D model scanner for surface material classification and hazard mapping.</p>
        </a>
        
        <a href="generate-assets.html" class="app-card">
            <h3>🛠️ Asset Generator</h3>
            <p>Web-based tool for generating procedural 3D models and GLB assets.</p>
        </a>
        
        <a href="implement.html" class="app-card">
            <h3>📋 Implementation Tracker</h3>
            <p>Development checklist and progress tracking dashboard.</p>
        </a>
        
        <a href="maptools.html" class="app-card">
            <h3>🗺️ Map Inspector</h3>
            <p>Basic GLB model viewer with corrosion detection capabilities.</p>
        </a>
    </div>
    
    <h2>📚 Documentation</h2>
    <ul>
        <li><a href="README.md">README</a> - Quick start guide</li>
        <li><a href="DISSERTATION_PROPOSAL.md">Dissertation Proposal</a> - Academic research proposal</li>
    </ul>
</body>
</html>
EOF

echo "✅ Deployment files ready in 'deploy' directory"
echo ""
echo "🌐 To test locally:"
echo "   cd deploy && python3 -m http.server 8000"
echo ""
echo "📦 For GitHub Pages:"
echo "   1. Create a new repository on GitHub"
echo "   2. Copy deploy/* to repository root"
echo "   3. Enable GitHub Pages in repository settings"
echo ""
echo "☁️ For Netlify:"
echo "   1. Drag the 'deploy' folder to Netlify drop zone"
echo "   2. Your site will be live instantly"
