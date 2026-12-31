---
status: stub
created: 2024-01-27
modified: 2026-04-15
---
#Biology 
## Structures
* [[Nodes of Ranvier]]
* [[Myelin]]
* [[Synapse]]

## Action Potential Phases
```mermaid
flowchart LR
  R["Resting (-70 mV)"] -->|"Stimulus"| T["Threshold (-55 mV)"]
  T -->|"Voltage-gated Na+ open"| D["Depolarization (+30 mV)"]
  D -->|"Na+ inactivate, K+ open"| RP["Repolarization"]
  RP -->|"Slow K+ close"| HP["Hyperpolarization (-80 mV)"]
  HP -->|"Na+/K+ ATPase"| R
```