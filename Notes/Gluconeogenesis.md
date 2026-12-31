---
status: solid
created: 2024-01-27
modified: 2026-04-23
---
#Biochemistry 
Conversion of pyruvate to glucose. When running in conjunction with [[glycolysis]], it is a [[futile cycle]]

## Bypass Steps vs. Glycolysis
```mermaid
flowchart BT
  PYR["Pyruvate"] -->|"1. Pyruvate Carboxylase (-ATP)"| OAA["Oxaloacetate"]
  OAA -->|"2. PEPCK (-GTP)"| PEP["PEP"]
  PEP -.->|"Shared reversible steps"| FBP["Fructose-1,6-BP"]
  FBP -->|"3. Fructose-1,6-bisphosphatase"| F6P["Fructose-6-P"]
  F6P -.->|"Phosphoglucose Isomerase"| G6P["Glucose-6-P"]
  G6P -->|"4. Glucose-6-phosphatase"| G["Glucose"]
```

![[Assets/Images/Pasted image 20231210104201.png|400]]
## Reactions
Essentially just the reverse of [[glycolysis]], but the enzymes switched are those that use ATP for glycolysis (those shown in red above)
1. [[Pyruvate]]
	1. [[Pyruvate Carboxylase]] produces [[oxaloacetate]], which is catalyzed to become [[phosphoenol pyruvate]] by
	2. [[PEPCK]]
2. [[Phosphoenol Pyruvate]]
	1. [[Enolase]]
3. [[2-Phosphoglycerate]]
	1. [[Phosphoglycerate Mutase]]
4. [[3-Phosphoglycerate]]
	1. [[Phosphoglycerate Kinase]]
5. [[1,3-Bisphosphoglycerate]]
	1. 
6. [[Glyceraldehyde-3-Phosphate]]
7. [[Fructose-1,6-Bisphosphate]]
8. [[Fructose-6-Phosphate]]
9. [[Glucose-6-Phosphate]]
10. [[Glucose]]