# Doctoral Dissertation Proposal

## Utrecht University — Department of Information and Computing Sciences

---

**Title:**
**Neuroevolution-Driven Autonomous Navigation on Web-Based 3D Digital Twins: A Framework for Real-Time Surface Hazard Detection and Adaptive Path Planning**

**Candidate:** [Your Name]
**Proposed Supervisory Team:** [To be confirmed with the department]
**Target Programme:** PhD in Computing Sciences / Intelligent Systems
**Proposed Start Date:** [Academic Year]

---

## 1. Abstract

This proposal presents a research programme centred on an integrated framework that combines **neuroevolutionary computation**, **browser-based 3D digital twin rendering**, and **automated surface hazard detection** for training autonomous navigation agents entirely within the web platform. The framework—whose functional prototype already exists—evolves populations of neural-network-controlled vehicles using genetic algorithms inside a real-time Three.js simulation, where they learn to navigate complex, multi-layered 3D terrain models derived from real-world scanned environments (seasonal GLB maps of approximately 60 MB each). A complementary pipeline of Python-based and browser-based tools performs automated surface material classification through raycasting, generating corrosion and hazard maps that constrain the navigable track. The research will formalise this system, introduce novel contributions in fitness landscape design for multi-terrain neuroevolution, develop scalable web-based digital twin architectures for sim-to-real transfer, and rigorously evaluate the approach against established baselines. The work is positioned at the intersection of evolutionary computation, autonomous systems, computer graphics, and digital twin engineering—areas of active strength within the Utrecht Department of Information and Computing Sciences.

---

## 2. Introduction and Motivation

### 2.1 Context

Autonomous navigation in complex, unstructured environments remains a central challenge in intelligent systems research. Traditional approaches rely on large-scale cloud-based training pipelines (e.g., reinforcement learning in Unity/Unreal Engine) that demand substantial computational infrastructure and specialised expertise. Meanwhile, industry and civil engineering increasingly require **digital twin** platforms—virtual replicas of physical assets—for infrastructure monitoring, hazard detection, and predictive maintenance. Current digital twin solutions, however, are typically siloed: inspection tools are separate from navigation planners, and neither integrates evolutionary learning.

### 2.2 The Gap

Three underexplored intersections motivate this research:

1. **Neuroevolution in lightweight, accessible environments.** While neuroevolution has proven effective for control tasks (Stanley & Miikkulainen, 2002; Such et al., 2017), nearly all autonomous driving applications use heavyweight simulators (CARLA, AirSim, TORCS). No systematic study examines whether competitive driving policies can emerge from browser-native, GPU-light evolutionary training on real-world 3D geometry. Crucially, population-based genetic algorithms do not require continuous gradient computation or back-propagation through time, eliminating the GPU-intensive automatic differentiation overhead that deep RL methods (PPO, SAC) depend on. This makes neuroevolution a potentially ideal fit for the constrained execution budget of a browser tab, where JavaScript's single-threaded event loop and WebGL's limited compute shader support would bottleneck gradient-based methods far more severely than a forward-pass-only evolutionary evaluation loop.

2. **Web-based digital twins as training worlds.** The WebGL/WebGPU ecosystem has matured (Three.js, Babylon.js), yet academic research has largely overlooked the web browser as a serious simulation host for evolutionary robotics. Browser-based systems offer unique advantages: zero installation, cross-platform availability, built-in visualisation, and crowd-sourced evaluation potential.

3. **Unified hazard-detection-to-navigation pipelines.** Surface inspection (corrosion detection, terrain classification) and autonomous path planning are typically solved in isolation. A tightly coupled system—where detected hazard zones directly shape the fitness landscape and track constraints of evolving agents—has not been formally studied.

### 2.3 The Existing Prototype

The candidate has developed a working prototype that demonstrates the feasibility of this integration:

- **`ga-sim.html`** (~2,800 lines): A self-contained browser application implementing a full genetic algorithm training loop with tournament selection, crossover, adaptive mutation, elitism, and a hall-of-fame mechanism. A population of neural-network-controlled cars navigates 3D environments rendered in real-time via Three.js.
- **Car physics engine**: A hybrid kinematic–dynamic bicycle model with slip angles, cornering stiffness, friction circles, and speed-blended steering that produces realistic vehicle behaviour.
- **Five-ray sensor array**: Directional raycasting with binary-search edge refinement for boundary detection, feeding a feedforward neural network (architecture: 5 sensors + 4 guidance signals → hidden layers → throttle + steering).
- **Multi-map support**: Procedurally generated tracks and imported real-world GLB models (seasonal environments: `spring.glb`, `summer.glb`, `winter.glb`, `mountain.glb`, totalling ~228 MB of scanned geometry).
- **Layer-aware terrain following**: Multi-hit raycasting with preferred-height surface selection to handle tunnels, bridges, and stacked geometry.
- **Corrosion/hazard detection pipeline**: Both a Python tool (`mapdetect.py`, using `trimesh`) and a browser-based tool (`maptools2.html`) that scan 3D models via raycasting, classify surface materials (road, grass, dirt, sand, rock, etc.), and export hazard maps as CSV.
- **A\* path planning**: Grid-based A\* pathfinding on a 2D track mask with Catmull-Rom smoothing, providing route guidance signals to evolving agents.
- **Interactive tooling**: Map inspection, corrosion visualisation (instanced mesh overlay), wireframe rendering, and CSV import/export for iterative track labelling.

This prototype serves as both the empirical foundation and the primary engineering artefact of the proposed doctoral work.

---

## 3. Research Questions

The dissertation will address the following research questions:

> **RQ1.** How effectively can neuroevolutionary algorithms train autonomous navigation agents within browser-based 3D digital twin environments, and how does their performance compare to reinforcement-learning baselines (PPO, SAC) trained in traditional simulators?

> **RQ2.** What fitness function design principles maximise learning efficiency for multi-terrain, multi-hazard navigation tasks where the drivable surface is dynamically constrained by automated surface classification?

> **RQ3.** To what extent can automated 3D surface hazard detection (material-based raycasting classification) serve as a reliable, real-time constraint generator for evolutionary navigation training, and what are its accuracy–throughput trade-offs?

> **RQ4.** What architectural patterns enable scalable, performant web-based digital twin simulations suitable for population-based evolutionary training (tens to hundreds of concurrent agents) on commodity hardware?

> **RQ5.** Can policies evolved in the browser-based digital twin transfer to higher-fidelity simulators or real-world robotic platforms (sim-to-real), and what domain-adaptation mechanisms are required?

---

## 4. Theoretical Framework

### 4.1 Neuroevolution and Evolutionary Robotics

The work builds on the NeuroEvolution of Augmenting Topologies (NEAT) tradition (Stanley & Miikkulainen, 2002) and more recent large-scale evolutionary strategies (Salimans et al., 2017; Such et al., 2017). The prototype currently uses a fixed-topology feedforward network evolved via truncation selection with tournament-based crossover and Gaussian mutation. The doctoral research will extend this to:

- **Topology search** (NEAT/HyperNEAT) to discover optimal sensor-to-actuator mappings.
- **Novelty search** (Lehman & Stanley, 2011) to encourage exploration of diverse driving strategies, particularly on complex multi-layer maps.
- **Quality-Diversity algorithms** (MAP-Elites; Mouret & Clune, 2015) to maintain a repertoire of behaviourally diverse driving policies, each specialised for different terrain conditions.

### 4.2 Digital Twin Theory

Following Grieves' (2014) digital twin paradigm and its extension to infrastructure monitoring (Tao et al., 2019), the research positions the web-based 3D environment as a **lightweight digital twin** of physical terrain. The key theoretical contribution is formalising the **twin-as-training-world** concept: the digital twin is not merely a monitoring/visualisation tool but an active evolutionary substrate.

### 4.3 Vehicle Dynamics Modelling

The existing bicycle model (Rajamani, 2012) with lateral tyre force modelling (Pacejka's "Magic Formula" simplified to linear cornering stiffness) provides a physics-based grounding. The research will formally analyse the fidelity–performance trade-off: how much physical accuracy is necessary for evolved policies to transfer out of the browser environment.

### 4.4 Kalman Filtering for State Estimation and Sensor Fusion

Raw sensor observations in the simulation—the five-ray distance readings and the vehicle's own kinematic state (position, heading, velocity)—are subject to discrete-timestep aliasing, raycasting quantisation noise (due to the binary-search edge-refinement step size), and multi-layer surface ambiguity on complex maps. A **linear Kalman filter** (Kalman, 1960) will be introduced to fuse these noisy observations into a smooth, consistent state estimate before they are fed to the neural network controller. Specifically:

- **Vehicle state estimation**: A constant-velocity Kalman filter will track the car's longitudinal and lateral velocity, yaw rate, and position, bridging the gap between the discrete physics timestep (currently 16.67 ms) and the potentially irregular sensor updates. This produces a de-noised state vector that improves the signal quality available to the evolving neural networks.
- **Sensor smoothing**: Each of the five ray-distance channels will be filtered with an independent scalar Kalman filter (process noise tuned to expected track-edge curvature) to suppress single-frame spikes caused by mesh seams, T-junctions in the 3D geometry, or transient multi-layer hits during tunnel transitions.
- **Terrain height tracking**: The preferred-height surface selection mechanism (which resolves the correct road layer on stacked geometry) will be augmented with a Kalman predictor that anticipates the next surface height from the vehicle's vertical velocity, preventing snap-jumps when the raycaster momentarily loses the active layer.

The research will evaluate whether Kalman-filtered observations improve evolutionary learning speed and final policy robustness compared to raw sensor inputs, and will characterise the optimal process-noise and measurement-noise covariance parameters across map types. An **Extended Kalman Filter (EKF)** variant will also be tested for the nonlinear bicycle-model dynamics, following the formulation in Thrun, Burgard, & Fox (2005).

### 4.5 Computational Geometry for Terrain Analysis

The hazard detection pipeline applies Monte Carlo raycasting (Pharr & Humphreys, 2010) to classify surface materials. The research will formalise this as a **spatial occupancy classification** problem and develop adaptive sampling strategies that concentrate rays on ambiguous boundaries.

---

## 5. Methodology

### 5.1 Research Design

The research follows a **design science** methodology (Hevner et al., 2004), structured in four phases:

| Phase | Duration | Focus |
|-------|----------|-------|
| **Phase 1: Formalisation** | Months 1–12 | Formalise the framework; define fitness landscapes; establish benchmarks |
| **Phase 2: Algorithm Development** | Months 10–24 | Implement NEAT, novelty search, MAP-Elites; develop adaptive hazard-constrained fitness |
| **Phase 3: Evaluation** | Months 20–36 | Systematic comparison vs. RL baselines; scalability analysis; user studies |
| **Phase 4: Transfer & Synthesis** | Months 30–48 | Sim-to-real transfer experiments; write dissertation |

### 5.2 Phase 1 — Formalisation and Benchmarking (Year 1)

**Objectives:**
- Formalise the mathematical model of the simulation environment (state space, action space, observation model, physics model).
- Define a standardised benchmark suite using the existing maps (procedural `simpletrack`, seasonal maps `spring`/`summer`/`winter`/`mountain`) with controlled difficulty levels.
- Establish baseline performance metrics: lap time, distance travelled, track adherence rate, hazard avoidance rate, learning speed (generations to convergence).
- Publish a dataset of 3D scanned environments with labelled surfaces (corrosion maps) as an open research resource.

**Methods:**
- Formalise the car–environment interaction as a Partially Observable Markov Decision Process (POMDP) where observations are the 5-ray sensor array plus route guidance signals.
- Instrument the prototype with logging and reproducibility infrastructure (seed control, trajectory recording, fitness curve export).
- Develop a headless (off-screen) simulation mode for batch experiments.

**Expected outputs:**
- **Paper 1:** "A Browser-Based Neuroevolution Benchmark for Autonomous Navigation on 3D Digital Twins" — Workshop/conference paper introducing the benchmark.

### 5.3 Phase 2 — Algorithm Development (Year 2)

**Objectives:**
- Implement and compare multiple neuroevolutionary strategies within the browser framework.
- Develop a **hazard-constrained fitness function** that dynamically incorporates surface classification results.
- Introduce **curriculum learning** over maps of increasing complexity (flat track → seasonal multi-layer terrain).
- Investigate **multi-objective evolution** (speed vs. safety vs. energy efficiency).

**Methods:**
- **Algorithm implementation:** Port NEAT, CMA-ES, and MAP-Elites to the browser runtime (JavaScript/WebAssembly). Compare against the current fixed-topology GA.
- **Fitness landscape study:** Systematically vary fitness function components (distance weight, speed bonus, hazard penalty, lap completion reward, A\* route adherence) and measure convergence speed and final performance using factorial experimental design.
- **Adaptive constraint integration:** When the corrosion detection pipeline identifies new hazard zones (e.g., a previously unknown off-road patch is detected), measure how quickly the evolving population adapts its behaviour without full retraining.
- **Scalability testing:** Profile WebGL rendering, raycasting, and neural network inference costs as population size scales from 1 to 200 agents.

**Expected outputs:**
- **Paper 2:** "Hazard-Aware Neuroevolution: Integrating Automated Surface Classification into Evolutionary Fitness for Autonomous Navigation" — Journal paper (target: Evolutionary Computation or IEEE TEVC).
- **Paper 3:** "Scaling Evolutionary Robotics to the Browser: Architecture and Performance of Web-Based Population Training" — Conference paper (target: GECCO or EvoApplications).

### 5.4 Phase 3 — Evaluation and Comparison (Year 3)

**Objectives:**
- Rigorous comparison of neuroevolutionary approaches against deep reinforcement learning baselines.
- Evaluate the surface hazard detection pipeline's accuracy against manually labelled ground truth.
- Conduct user studies on the interactive map tooling.

**Methods:**
- **RL baselines:** Train PPO and SAC agents (via stable-baselines3 / TensorFlow.js) on the same observation and action spaces. Compare sample efficiency, final performance, and computational cost.
- **Hazard detection evaluation:** Create a manually labelled ground-truth dataset for a subset of map cells. Compute precision, recall, F1-score, and IoU of the automated raycasting classification against this ground truth. Analyse the effect of scan density (grid resolution) on accuracy.
- **User study:** Deploy the interactive map tools (`maptools.html`, `maptools2.html`) to infrastructure inspection professionals (N ≥ 20). Measure task completion time, classification agreement with experts, and System Usability Scale (SUS) scores.
- **Ablation studies:** Systematically ablate each system component (A\* guidance, hazard penalty, terrain following, sensor count) to quantify individual contributions.

**Expected outputs:**
- **Paper 4:** "Neuroevolution vs. Deep Reinforcement Learning for Autonomous Navigation in Lightweight 3D Simulators: A Systematic Comparison" — Journal paper (target: Neural Computing and Applications or Artificial Intelligence).
- **Paper 5:** "Interactive Web-Based Corrosion Detection on 3D Digital Twins: Accuracy, Usability, and Integration with Autonomous Navigation" — Conference paper (target: ACM CHI or IEEE VR).

### 5.5 Phase 4 — Transfer and Dissertation (Year 4)

**Objectives:**
- Investigate sim-to-real transfer of evolved driving policies.
- Integrate findings into a coherent dissertation.

**Methods:**
- **Sim-to-sim transfer:** Export evolved neural network weights and evaluate them in a higher-fidelity simulator (CARLA/Webots) with the same map geometry.
- **Real-world transfer (exploratory):** Deploy evolved policies on a small-scale robotic car (e.g., Duckiebot or JetBot) navigating a physical track. Measure the reality gap and test domain randomisation as a mitigation strategy. Specifically, the Three.js training environment will be systematically perturbed across episodes by randomising: (a) **sensor noise**—injecting Gaussian noise into the five ray-distance readings and Kalman filter measurements to simulate real-world IR/LIDAR imprecision; (b) **friction coefficients**—varying `C_DRAG`, `C_RR`, `CA_F`, and `CA_R` within ±30% of nominal values to account for real tyre–surface variability; (c) **rendering and lighting conditions**—altering sun direction, fog density, and ambient light intensity to prevent policies from overfitting to specific visual cues; and (d) **track geometry perturbation**—applying small random displacements to track-mask boundaries to simulate imprecise real-world lane markings. The effect of each randomisation axis will be isolated through a factorial ablation to identify which perturbations contribute most to closing the sim-to-real gap.
- **Framework release:** Package the system as an open-source toolkit with documentation, API, and example maps.

**Expected outputs:**
- **Paper 6:** "From Browser to Road: Sim-to-Real Transfer of Neuroevolved Driving Policies from Web-Based Digital Twins" — Conference or journal paper.
- **Dissertation manuscript.**

---

## 6. Technical Architecture of the Framework

The following summarises the existing and proposed system architecture:

```
┌─────────────────────────────────────────────────────────────────────┐
│                        WEB BROWSER RUNTIME                          │
│                                                                     │
│  ┌──────────────┐  ┌──────────────┐  ┌────────────────────────────┐│
│  │  THREE.js     │  │  GA Engine    │  │  Neural Network Engine     ││
│  │  Renderer     │  │              │  │  (Feedforward / NEAT)      ││
│  │  - GLB Loader │  │  - Selection │  │  - Forward pass            ││
│  │  - Raycasting │  │  - Crossover │  │  - Genome encoding         ││
│  │  - Instanced  │  │  - Mutation  │  │  - Topology evolution      ││
│  │    Meshes     │  │  - Elitism   │  │                            ││
│  │  - Fog, Sky   │  │  - HoF      │  │                            ││
│  └──────┬───────┘  └──────┬───────┘  └────────────┬───────────────┘│
│         │                  │                        │               │
│  ┌──────▼──────────────────▼────────────────────────▼──────────────┐│
│  │                    SIMULATION CORE                               ││
│  │  - Bicycle Model Physics (slip angles, friction circle)         ││
│  │  - Kalman Filter State Estimation (vehicle pose, velocity, yaw) ││
│  │  - 5-Ray Sensor Array (track boundary detection)                ││
│  │  - Kalman Sensor Smoothing (per-ray noise filtering)            ││
│  │  - Multi-layer Terrain Following (preferred-height raycasting   ││
│  │    + Kalman height predictor for layer continuity)              ││
│  │  - A* Route Guidance (grid-based pathfinding on track mask)     ││
│  │  - Collision & Off-track Detection                              ││
│  │  - Fitness Evaluation (distance, speed, laps, hazard avoidance) ││
│  └──────┬──────────────────────────────────────────────────────────┘│
│         │                                                           │
│  ┌──────▼──────────────────────────────────────────────────────────┐│
│  │               HAZARD DETECTION PIPELINE                         ││
│  │  - Material-based raycasting (mesh label / point-cloud modes)   ││
│  │  - 2D Track Mask generation (BFS flood-fill from spawn)         ││
│  │  - Corrosion grid (spatial hashing)                             ││
│  │  - Instanced visualisation overlay                              ││
│  └─────────────────────────────────────────────────────────────────┘│
│                                                                     │
│  ┌──────────────────────────────────────────────────────────────────┐│
│  │              3D DIGITAL TWIN MAPS                                ││
│  │  spring.glb (60MB) │ summer.glb (61MB) │ winter.glb (65MB)     ││
│  │  mountain.glb (42MB) │ simpletrack.glb (procedural, 361KB)     ││
│  └──────────────────────────────────────────────────────────────────┘│
└─────────────────────────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────────────────────────┐
│                    OFFLINE TOOLING (Python)                          │
│  mapdetect.py — Trimesh-based 3D model scanner                     │
│  mapoutput.py — 3D point cloud visualisation (matplotlib)          │
│  mapcsv.py   — Corrosion CSV analysis and plotting                 │
│  sp.py       — GLB metadata inspector                              │
└─────────────────────────────────────────────────────────────────────┘
```

---

## 7. Expected Contributions

This dissertation aims to deliver the following contributions to the field:

### 7.1 Theoretical Contributions
1. **Formalisation of the digital-twin-as-evolutionary-substrate paradigm** — A theoretical model positioning lightweight web-based digital twins as viable environments for neuroevolutionary training, with analysis of the fidelity–transferability trade-off.
2. **Hazard-constrained fitness landscape theory** — A formal framework for dynamically integrating automated surface classification results into evolutionary fitness functions.
3. **Scalability analysis of browser-based evolutionary robotics** — Characterisation of the computational limits and architectural requirements for running population-based evolutionary algorithms in WebGL environments.

### 7.2 Engineering Contributions
4. **Open-source browser-based neuroevolution framework** — A production-quality toolkit for evolving autonomous navigation agents in Three.js environments, with standardised APIs for custom maps, sensors, and fitness functions.
5. **Multi-terrain benchmark suite** — A set of 3D environments (procedural + real-world scans) with labelled surfaces, standardised metrics, and baseline results.
6. **Integrated hazard-detection-to-navigation pipeline** — A unified system where surface inspection results directly constrain and guide evolutionary training without manual intervention.

### 7.3 Empirical Contributions
7. **Systematic comparison of neuroevolution vs. deep RL** for autonomous navigation in lightweight simulators.
8. **Accuracy evaluation of raycasting-based surface classification** against expert-labelled ground truth.
9. **Sim-to-real transfer study** from browser-based evolved policies to physical robotic platforms.

---

## 8. Alignment with Utrecht University Research Strengths

This research aligns with several established research groups within the **Department of Information and Computing Sciences** at Utrecht University:

- **Intelligent Systems Group**: The neuroevolution and evolutionary computation components directly align with the group's expertise in AI, optimisation, and autonomous systems. Utrecht has a long tradition in evolutionary computing, including contributions to multi-objective optimisation and quality-diversity methods.

- **Game and Media Technology Group**: The real-time 3D rendering, physics simulation, and interactive browser-based tooling intersect with the group's expertise in computer graphics, simulation, and interactive systems.

- **Software Technology Group**: The web platform engineering, architecture design, and scalability analysis connect to the group's work on software engineering and system design.

- **Geographical Information Systems**: The digital twin aspects, terrain analysis, and spatial data processing relate to Utrecht's strengths in geoinformatics and spatial computing.

The interdisciplinary nature of the research—spanning evolutionary computation, computer graphics, autonomous systems, and digital twin engineering—positions it to foster collaboration across these groups.

---

## 9. Ethical Considerations

- **Data provenance**: All 3D map models are either procedurally generated or obtained with appropriate licensing. The research will clearly document the provenance of all assets.
- **Environmental impact**: Browser-based training is inherently more energy-efficient than GPU-cluster-based deep RL training. The dissertation will include a computational carbon footprint analysis comparing the two paradigms.
- **Safety**: Evolved driving policies are studied in simulation only. Any real-world transfer experiments will be conducted on small-scale robots in controlled environments with appropriate safety protocols.
- **Reproducibility**: All code, data, and experimental configurations will be released under an open-source licence to enable full reproducibility.

---

## 10. Timeline

| Year | Quarter | Milestone |
|------|---------|-----------|
| 1 | Q1–Q2 | Literature review; formalise POMDP model; instrument prototype for experiments |
| 1 | Q3–Q4 | Develop benchmark suite; establish baselines; submit Paper 1 |
| 2 | Q1–Q2 | Implement NEAT/MAP-Elites in browser; hazard-constrained fitness experiments |
| 2 | Q3–Q4 | Scalability analysis; curriculum learning; submit Papers 2 & 3 |
| 3 | Q1–Q2 | RL baseline comparison; ablation studies; hazard detection accuracy evaluation |
| 3 | Q3–Q4 | User study on map tools; submit Papers 4 & 5 |
| 4 | Q1–Q2 | Sim-to-real transfer experiments; submit Paper 6 |
| 4 | Q3–Q4 | Dissertation writing and defence |

---

## 11. Required Resources

- **Computational**: Standard workstation with modern GPU (for headless batch experiments and RL baselines); no HPC cluster required for core neuroevolution work (a key advantage of the approach).
- **Hardware (for sim-to-real)**: Small-scale robotic car platform (e.g., Duckiebot, ~EUR 200) and a physical test track.
- **Software**: All core tools are open-source (Three.js, trimesh, Python scientific stack). No proprietary licences required.
- **Travel**: Budget for 2–3 conference presentations per year (GECCO, EvoApplications, CHI or IEEE VR).

---

## 12. Preliminary Publications and Evidence of Feasibility

The existing prototype provides strong evidence of feasibility:

1. **Functional neuroevolution loop**: The GA successfully evolves driving policies that learn to navigate the procedural track, demonstrating convergence within ~40–60 generations.
2. **Multi-map loading**: Real-world 3D models (60+ MB GLB files) load and render at interactive framerates in the browser with multi-layer terrain following.
3. **Hazard detection pipeline**: Both Python and browser-based tools successfully classify surface materials and generate track constraint maps from 3D geometry.
4. **Physics fidelity**: The bicycle model with slip angles produces qualitatively realistic driving behaviour including understeer, oversteer recovery, and speed-dependent handling.
5. **A\* integration**: Grid-based pathfinding generates smooth route guidance that significantly accelerates evolutionary learning.

The candidate is actively developing and refining this system, demonstrating strong software engineering skills and domain expertise.

---

## 13. References

- Grieves, M. (2014). Digital Twin: Manufacturing Excellence through Virtual Factory Replication. *White Paper, Florida Institute of Technology*.
- Hevner, A. R., March, S. T., Park, J., & Ram, S. (2004). Design Science in Information Systems Research. *MIS Quarterly*, 28(1), 75–105.
- Kalman, R. E. (1960). A New Approach to Linear Filtering and Prediction Problems. *Journal of Basic Engineering*, 82(1), 35–45.
- Lehman, J., & Stanley, K. O. (2011). Abandoning Objectives: Evolution Through the Search for Novelty Alone. *Evolutionary Computation*, 19(2), 189–223.
- Mouret, J.-B., & Clune, J. (2015). Illuminating Search Spaces by Mapping Elites. *arXiv preprint arXiv:1504.04909*.
- Pharr, M., & Humphreys, G. (2010). *Physically Based Rendering: From Theory to Implementation*. Morgan Kaufmann.
- Rajamani, R. (2012). *Vehicle Dynamics and Control* (2nd ed.). Springer.
- Salimans, T., Ho, J., Chen, X., Sidor, S., & Sutskever, I. (2017). Evolution Strategies as a Scalable Alternative to Reinforcement Learning. *arXiv preprint arXiv:1703.03864*.
- Stanley, K. O., & Miikkulainen, R. (2002). Evolving Neural Networks through Augmenting Topologies. *Evolutionary Computation*, 10(2), 99–127.
- Such, F. P., Madhavan, V., Conti, E., Lehman, J., Stanley, K. O., & Clune, J. (2017). Deep Neuroevolution: Genetic Algorithms Are a Competitive Alternative for Training Deep Neural Networks for Reinforcement Learning. *arXiv preprint arXiv:1712.06567*.
- Tao, F., Zhang, H., Liu, A., & Nee, A. Y. C. (2019). Digital Twin in Industry: State-of-the-Art. *IEEE Transactions on Industrial Informatics*, 15(4), 2405–2415.
- Thrun, S., Burgard, W., & Fox, D. (2005). *Probabilistic Robotics*. MIT Press.

---

## 14. Appendix: System Inventory

| Component | File | Language | Lines | Description |
|-----------|------|----------|-------|-------------|
| GA Simulation | `ga-sim.html` | HTML/JS | ~2,827 | Core neuroevolution engine, physics, rendering, HUD |
| 3D World Explorer | `world.js` | JS | ~732 | Procedural terrain, first-person exploration |
| Asset Generator | `generate-assets.html` | HTML/JS | ~264 | Procedural GLB export for tracks and cars |
| Implementation Tracker | `implement.html` | HTML | ~906 | Development checklist and progress dashboard |
| Map Scanner | `mapdetect.py` | Python | 103 | Trimesh-based 3D raycasting hazard detection |
| Point Cloud Viewer | `mapoutput.py` | Python | 79 | 3D matplotlib visualisation of scan results |
| CSV Analyser | `mapcsv.py` | Python | 64 | Corrosion data plotting and analysis |
| GLB Inspector | `sp.py` | Python | 35 | Binary GLB metadata extraction |
| Map Tool v1 | `maptools.html` | HTML/JS | ~249 | Browser-based GLB viewer with corrosion detection |
| Map Tool v2 | `maptools2.html` | HTML/JS | ~609 | Advanced layered corrosion detector with paint tools |
| **3D Models** | `models/` | GLB | 5 maps | spring (60MB), summer (61MB), winter (65MB), mountain (42MB), simpletrack (361KB), car (586KB) |
| **Hazard Data** | `*.csv` | CSV | 4 files | simpletrack (195KB), spring (5KB), mountain (8KB), sdf (5KB) |

---

*This proposal is based on a functional prototype demonstrating the core contributions. The candidate welcomes discussion with potential supervisors regarding the refinement of research questions, methodology, and alignment with ongoing departmental research programmes.*
