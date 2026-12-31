---
aliases:
  - Krebs Cycle
  - Citric Acid Cycle
  - Tricarboxylic Acid Cycle
status: solid
created: 2024-01-27
modified: 2026-04-23
---
#Biochemistry
Produces 3 [[NADH]], 1 [[FADH2]], 1 GTP (or ATP), and 2 [[CO2]] per cycle (2 cycles per glucose; plus 1 NADH and 1 CO₂ per pyruvate from [[PDC]])

## Pathway Flowchart
```mermaid
flowchart TD
  PYR["Pyruvate"] -->|"PDC (+NADH, -CO2)"| ACOA["Acetyl-CoA (2C)"]
  ACOA -->|"Citrate Synthase (+OAA)"| CIT["Citrate (6C)"]
  CIT -->|"Aconitase"| ISO["Isocitrate (6C)"]
  ISO -->|"Isocitrate DH (+NADH, -CO2)"| AKG["alpha-Ketoglutarate (5C)"]
  AKG -->|"alpha-KGDH (+NADH, -CO2)"| SUCCOA["Succinyl-CoA (4C)"]
  SUCCOA -->|"Succinyl-CoA Synthetase (+GTP)"| SUC["Succinate (4C)"]
  SUC -->|"Succinate DH (+FADH2)"| FUM["Fumarate (4C)"]
  FUM -->|"Fumarase (+H2O)"| MAL["Malate (4C)"]
  MAL -->|"Malate DH (+NADH)"| OAA["Oxaloacetate (4C)"]
  OAA --> CIT
```

![[Assets/Images/Pasted image 20231116080518.png|900]]
## [Mnemonic](https://www.youtube.com/watch?v=RnL71vnCMCY)
* [[Pyruvate]]
	* [[PDC]]
* [[Acetyl-CoA]]
	* [[Citrate Synthase]]
* Can: [[Citrate]]
	* [[Aconitase]]
* I: [[Isocitrate]]
	* [[Isocitrate Dehydrogenase]]
* Keep: $\displaystyle \alpha$-Ketoglutarate ([[Alpha-Ketoglutarate]])
	* $\displaystyle \alpha$-Ketoglutarate Dehydrogenase Complex ([[Alpha-Ketoglutarate Dehydrogenase Complex]])
* Selling: [[Succinyl-CoA]]
	* [[Succinyl-CoA Synthetase]]
* Substances: [[Succinate]]
	* [[Succinate Dehydrogenase]]
* For: [[Fumarate]]
	* [[Fumarase]]
* Money: [[Malate]]
	* [[Malate Dehydrogenase]]
* Officer: [[Oxaloacetate]]
	* [[Citrate Synthase]]
## Topics
* [[Anaplerosis]]
* [[Cataplerosis]]
* [[Carbon Tracing]]