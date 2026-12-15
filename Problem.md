# Problem

## Mathematical model
### Assumptions
- Material stacks have a maximum capacity of 999.
- Trap stacks have a maximum capacity of 200.
- Each trap schematic consumes a specific amount of each material.
- You have a finite starting quantity of each material.

### Define

| Variable | Meaning                                               |
| -------- | ----------------------------------------------------- |
| $x_{i}$  | Number of traps crafted using schematic $i$           |
| $a_{ij}$ | Amount of material $j$ used required by schematic $i$ |
| $M_{j}$  | Starting quantity of material $j$                     |
| $S=999$  | Material stack limit                                  |
| $T=200$  | Trap stack limit                                      |

The material constraint is:
$$
\sum_{i}^N a_{ij}x_{i}\leq M_{j}
$$
Number of inventory slots used by crafting schematic $i$:
$$
\left\lceil \frac{x_{i}}{200} \right\rceil
$$
Remaining quantity of material $j$:
$$
R_{j}=M_{j}-\sum_{i} a_{ij}x_{i}
$$
Number of inventory slots used by remaining materials:
$$
\left\lceil \frac{R_{j}}{999} \right\rceil
$$
Number of inventory slots changed by crafting:
$$
F(x)= \sum_{j} \left\lceil \frac{R_{j}}{999} \right\rceil + \sum_{i} \left\lceil \frac{x_{i}}{200} \right\rceil
$$
Objective:
$$
\min F(x)
$$
Expanded:
$$
\min \left(\sum_{j} \left\lceil \frac{M_{j}-\sum_{i} a_{ij}x_{i}}{999} \right\rceil + \sum_{i} \left\lceil \frac{x_{i}}{200} \right\rceil \right)
$$
The sum inside $R_{j}$ is a dot product.

Let:
- $\mathbf{x}$ = vector of trap quantities crafted.
- $\mathbf{a}_{j}$ = vector of material $j$ required by trap schematics.
- $M_{j}$ = starting quantity of material $j$.

Then:
$$
R_{j} = M_{j} - \mathbf{a}_{j}^T \mathbf{x}
$$
For $N$ schematics and $K$ materials define
$$
A = \begin{bmatrix}
a_{11} & a_{12} & \dots & a_{1K} \\
a_{21} & a_{22} & \dots & a_{2K} \\
\vdots & \vdots & \ddots & \vdots \\
a_{N1} & a_{N2} & \dots & a_{NK}
\end{bmatrix}
$$
The entire remaining material vector:
$$
\mathbf{R} = \mathbf{M} - A^T \mathbf{x}
$$
And the material constraint:
$$
A^T \mathbf{x} \leq M
$$
And the objective:
$$
\min_{\mathbf{x}\in \mathbb{Z}_{\geq_{0}}^N} \left( \mathbf{1}^T_{K} \left\lceil \frac{M-A^T\mathbf{x}}{999} \right\rceil + \mathbf{1}^T_{K} \left\lceil \frac{\mathbf{x}}{200} \right\rceil\right)
$$
Removing the ceilings with two integer vectors
