// Marco Monster Hybrid
const P = {
    M:          1500,
    G:          9.8,
    B:          1.2,
    C:          1.3,
    H:          0.55,
    ENGINE_MAX: 4800,
    C_DRAG:     2.5,
    C_RR:       75,
    CA_F:       80000,
    CA_R:       80000,
    MU:         1.2,
    IZZ:        2200,
    MAX_STEER:  0.5,
    STEER_RATE: 0.08
};
let vx=0, vz=0, omega=0, heading=0, steerAngle=0;
// simulating frame
for(let i=0; i<3; i++) {
    steerAngle = 0.5;
    let throttle = 1.0;
    
    const sinH = Math.sin(heading), cosH = Math.cos(heading);
    let vlong = vz*cosH + vx*sinH; // Forward speed
    let vlat  = vx*cosH - vz*sinH; // Right/Left speed 

    let Ftract = throttle * P.ENGINE_MAX;

    // Use pure kinematic at low speed
    if (Math.abs(vlong) < 2.0) {
        // Kinematic
        vlat = 0; // No slip
        const L = P.B + P.C;
        omega = (vlong * Math.tan(steerAngle)) / L;
        
        let ax_local = Ftract / P.M; // Ignoring drag at v~0
        vlong += ax_local * (1/60);
        
        // update world v
        vx = vlat*cosH + vlong*sinH;
        vz = -vlat*sinH + vlong*cosH;
        
        heading += omega * (1/60);
        
        console.log("KINEMATIC", {vlong, omega, heading});
    } else {
        // Dynamic
        // Add dynamic calculation
        console.log("DYNAMIC", {vlong});
    }
}
