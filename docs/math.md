# The math behind the optimizer

## 0. About this file
This file was written clean and optimized further by Claude from my initial derivations.

## 1. The problem in plain words

Your inventory is made of slots. A slot holds at most 999 of one material or at most 200 of one trap. Crafting turns materials into traps, which changes how many slots you use. For example, 2,000 planks take 3 slots, but if they become 200 traps, that is 1 slot.

**Goal:** choose how many of each trap to craft so that the inventory uses as few slots as possible.

## 2. Assumptions

- A material stack holds at most $S = 999$.
- A trap stack holds at most $T = 200$.
- Each trap schematic costs a fixed amount of each material.
- You can't spend more material than you have.
- Different materials never share a slot, and neither do different traps.

## 3. Notation

| Symbol | Meaning |
|---|---|
| $i = 1,\dots,N$ | Trap schematics |
| $j = 1,\dots,K$ | Materials |
| $x_i$ | Number of traps of schematic $i$ to craft (**what we choose**) |
| $a_{ij}$ | Amount of material $j$ that one trap of schematic $i$ costs |
| $M_j$ | Starting amount of material $j$ |
| $S = 999,\ T = 200$ | Material and trap stack limits |

Recycling is added in section 8. Until then, $M_j$ is simply what you own.

## 4. What crafting costs

Crafting $x_i$ traps of schematic $i$ uses $a_{ij}x_i$ of material $j$. Adding that up over all schematics gives the total use of material $j$, which must not exceed what you own:

$$
\sum_{i=1}^{N} a_{ij}\,x_i \;\le\; M_j \qquad \text{for every material } j
$$

What is left over afterwards:

$$
R_j = M_j - \sum_{i=1}^{N} a_{ij}\,x_i
$$

## 5. Counting slots

If you have $n$ items and one slot holds at most $q$, you need $\lceil n/q \rceil$ slots, where $\lceil\cdot\rceil$ rounds **up**. A partly filled slot still takes a whole slot.

| Items | Slot size | Slots |
|---|---|---|
| 998 | 999 | 1 |
| 999 | 999 | 1 |
| 1000 | 999 | 2 |
| 2500 | 999 | 3 |

So the slots used are:

- by traps of schematic $i$: $\left\lceil \dfrac{x_i}{T} \right\rceil$
- by leftover material $j$: $\left\lceil \dfrac{R_j}{S} \right\rceil$

## 6. The objective as sums

Total slots used after crafting:

$$
F(\mathbf{x}) = \sum_{j=1}^{K} \left\lceil \frac{R_j}{S} \right\rceil + \sum_{i=1}^{N} \left\lceil \frac{x_i}{T} \right\rceil
$$

Substituting $R_j$ gives it directly in terms of the $x_i$:

$$
\min_{x_i \in \mathbb{Z}_{\ge 0}} \;\; \sum_{j=1}^{K} \left\lceil \frac{M_j - \sum_{i} a_{ij}x_i}{S} \right\rceil + \sum_{i=1}^{N} \left\lceil \frac{x_i}{T} \right\rceil
\quad \text{subject to} \quad \sum_{i} a_{ij}x_i \le M_j
$$

The $x_i$ must be whole numbers, since you can't craft half a trap. That is the "integer" in integer linear program.

## 7. Compact vector form

Writing out every sum gets tedious, so we bundle the numbers.

**The recipe matrix.** Row $i$ is the recipe of schematic $i$:

$$
A = \begin{bmatrix}
a_{11} & a_{12} & \dots & a_{1K} \\
a_{21} & a_{22} & \dots & a_{2K} \\
\vdots & \vdots & \ddots & \vdots \\
a_{N1} & a_{N2} & \dots & a_{NK}
\end{bmatrix}
\qquad (N \times K)
$$

**Vectors.** $\mathbf{x}=(x_1,\dots,x_N)$ is the crafting plan and $\mathbf{M}=(M_1,\dots,M_K)$ is the stock.

**Why $A^T$ appears.** The total use of material $j$ is $\sum_i a_{ij}x_i$. That is the dot product of column $j$ of $A$ with $\mathbf{x}$. Doing it for all $j$ at once is the matrix product $A^T\mathbf{x}$, a vector with $K$ entries, one per material:

$$
\mathbf{R} = \mathbf{M} - A^T\mathbf{x}, \qquad A^T\mathbf{x} \le \mathbf{M}
$$

The inequality holds entry by entry. Let $\mathbf{1}_K$ and $\mathbf{1}_N$ be vectors of ones of length $K$ and $N$. Multiplying by them just adds up the entries, which gives the sums from section 6. The ceilings apply entry by entry:

$$
\min_{\mathbf{x} \in \mathbb{Z}_{\ge 0}^N} \;\; \mathbf{1}_K^T \left\lceil \frac{\mathbf{M} - A^T\mathbf{x}}{S} \right\rceil + \mathbf{1}_N^T \left\lceil \frac{\mathbf{x}}{T} \right\rceil
\quad \text{s.t.} \quad A^T\mathbf{x} \le \mathbf{M}
$$

The second all-ones vector has length $N$, because there is one entry per trap schematic.

## 8. Adding recycling

In this tool you may already own traps, and recycling returns 100% of the materials. Let $y_i$ be the traps of schematic $i$ you own and $\mathbf{m}$ your loose materials. Recycling everything returns $A^T\mathbf{y}$, so the solver starts from the **pool**:

$$
\mathbf{M} = \mathbf{m} + A^T\mathbf{y}
$$

Nothing else in the model changes. $\mathbf{x}$ is then the number of traps you hold at the end.

**Slots freed** is the slots you use now minus the slots after the plan:

$$
F_{\text{before}} = \sum_j \left\lceil \frac{m_j}{S} \right\rceil + \sum_i \left\lceil \frac{y_i}{T} \right\rceil, \qquad \text{freed} = F_{\text{before}} - F(\mathbf{x}^*)
$$

**It is never negative.** Choosing $\mathbf{x}=\mathbf{y}$ means "recycle everything, then recraft exactly what I had". The pool pays for that, and it ends in the same state as the start. So the best plan is at least as good as doing nothing.

## 9. The problem: ceilings aren't linear

Solvers handle linear constraints well, but $\lceil\cdot\rceil$ is not linear. The fix is to add a variable that counts the slots:

- $s_j$ = slots used by leftover material $j$
- $t_i$ = slots used by traps of schematic $i$

Both are whole numbers. We don't compute them with a ceiling. We only require that the slots can hold the items:

$$
S\,s_j \ge R_j, \qquad T\,t_i \ge x_i
$$

**Why that is enough.** The objective is to minimize $\sum s_j + \sum t_i$, so the solver makes each count as small as it can while still holding everything. The smallest whole number with $S s_j \ge R_j$ is exactly $\lceil R_j/S \rceil$.

Example: $R_j = 2500$ and $S=999$. We need $999\,s_j \ge 2500$, so $s_j \ge 2.5$, and the smallest integer is $s_j = 3$. That is the same as $\lceil 2500/999 \rceil = 3$.

Same answer, but every piece is now linear.

## 10. The final integer linear program

Substitute $R_j = M_j - \sum_i a_{ij}x_i$:

$$
\begin{aligned}
\min_{\mathbf{x},\mathbf{s},\mathbf{t}} \quad & \sum_{j=1}^{K} s_j + \sum_{i=1}^{N} t_i \\
\text{s.t.} \quad & \sum_i a_{ij}x_i \le M_j && \text{(can't spend more than the pool)} \\
& \sum_i a_{ij}x_i + S\,s_j \ge M_j && \text{(slots } s_j \text{ hold the leftover)} \\
& x_i \le T\,t_i && \text{(slots } t_i \text{ hold the traps)} \\
& x_i,\ s_j,\ t_i \in \mathbb{Z}_{\ge 0}
\end{aligned}
$$

In vector form:

$$
\min \ \mathbf{1}_K^T\mathbf{s} + \mathbf{1}_N^T\mathbf{t}
\quad\text{s.t.}\quad
\begin{cases}
A^T\mathbf{x} \le \mathbf{M} \\
A^T\mathbf{x} + S\,\mathbf{s} \ge \mathbf{M} \\
\mathbf{x} - T\,\mathbf{t} \le \mathbf{0}
\end{cases}
\qquad \mathbf{x},\mathbf{s},\mathbf{t} \in \mathbb{Z}_{\ge 0}
$$

Stacking everything into one vector $\mathbf{z} = [\mathbf{x};\mathbf{s};\mathbf{t}]$ gives the form the solver takes, $\min\ \mathbf{c}^T\mathbf{z}$ with $\mathbf{c} = [\mathbf{0};\mathbf{1}_K;\mathbf{1}_N]$:

$$
\begin{bmatrix} A^T & 0 & 0 \\ A^T & S\,I_K & 0 \\ I_N & 0 & -T\,I_N \end{bmatrix}
\mathbf{z}
\;
\begin{matrix} \le \mathbf{M} \\ \ge \mathbf{M} \\ \le \mathbf{0} \end{matrix}
$$

$I_K$ and $I_N$ are identity matrices (ones on the diagonal, zeros elsewhere). They just say "apply this to each entry separately".

## 11. Two refinements for speed and clarity

**Variable bounds.** Each variable has an obvious upper limit. Putting these limits in lets the solver discard hopeless options early:

$$
x_i \le \min_{j:\,a_{ij}>0} \left\lfloor \frac{M_j}{a_{ij}} \right\rfloor, \qquad
s_j \le \left\lceil \frac{M_j}{S} \right\rceil, \qquad
t_i \le \left\lceil \frac{x_i^{\max}}{T} \right\rceil
$$

The first bound says that you can't craft more traps than your scarcest ingredient allows.

**Identical recipes.** Some traps cost exactly the same materials, for example Floor Launcher and Wall Launcher. Splitting a count between them never saves a slot:

$$
\left\lceil \frac{p}{T} \right\rceil + \left\lceil \frac{q}{T} \right\rceil \ \ge\ \left\lceil \frac{p+q}{T} \right\rceil
$$

With $p=999$ and $q=601$, the left side is $5+4=9$ and the right side is $\lceil 1600/200\rceil = 8$. So all traps that share a recipe are merged into **one** variable. The variant you already own the most of represents the group. The plan is then split back into what to do with your actual traps:

$$
\text{kept}_i = \min(y_i, x_i), \qquad \text{recycle}_i = y_i - \text{kept}_i, \qquad \text{craft}_i = x_i - \text{kept}_i
$$

Recycling a trap and recrafting the same trap ends in the same state as keeping it, so skipping both steps loses nothing.

## 12. Why big inputs can be slow

The model has $2N+K$ variables and $2K+N$ constraints, which is small. The difficulty is the large coefficients $S=999$ and $T=200$. They make the solver's "relaxed" version (where whole numbers are not required) a weak guide to the real answer. With large stock the solver finds a good plan quickly but can take a long time to prove nothing is better. That is why the app can show a plan flagged as "time limit reached".
