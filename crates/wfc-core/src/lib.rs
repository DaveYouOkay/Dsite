//! Hex-grid Wave Function Collapse, as used by **harmonies-wfc** (procedural terrain inspired
//! by the board game *Harmonies*).
//!
//! Ported from `src/wfc/v2` of <https://github.com/Onsraa/harmonies-wfc> (commit `04c8a0b`),
//! by MrSebi06, triuyen, Onsraa and DaveYouOkay, and used here with the team's permission.
//! The original is a Bevy app; this crate keeps the algorithm and drops the engine, so it can
//! run in the browser as WebAssembly.
//!
//! Differences from the original, all deliberate:
//! - **Seeded RNG** (SplitMix64) instead of `rand::rng()`: the same seed rebuilds the same world.
//! - **Tile weights** for the random choice (all 1.0 = the original's uniform choice).
//! - **Deterministic order**: dense indices and sorted sets instead of `HashMap`/`HashSet`
//!   iteration, so results don't depend on hashing.
//! - **Two rule fixes**: the original wrote `x &= !(1<<A) | !(1<<B)`, which is always all ones
//!   (a no-op). It is now `&= !((1<<A) | (1<<B))`, so rivers and rocks really exclude those tiles.
//! - `reset()` restores all 9 possibilities (EMPTY included), like a fresh cell; the original
//!   restored 8 with a mismatched entropy.
//! - A cell left with no placeable tile returns an error instead of panicking, and a step
//!   budget stops endless repair loops (the caller can retry with another seed).

mod rng;

pub use rng::Rng;

/// Index of a tile type.
pub type TileId = u8;
/// Bit set of possible tiles (bit `t` = tile `t` still possible).
pub type Mask = u16;

pub const RIVER: TileId = 0;
pub const FIELD: TileId = 1;
pub const TRUNK: TileId = 2;
pub const LEAVES: TileId = 3;
pub const CITY: TileId = 4;
pub const CITY_TOP: TileId = 5;
pub const ROCK: TileId = 6;
pub const ROCK_TOP: TileId = 7;
/// Air above a finished column. Never chosen directly: it only appears through propagation.
pub const EMPTY: TileId = 8;
/// Placeable tiles (EMPTY excluded).
pub const TILE_COUNT: u8 = 8;
const ALL: Mask = 0x1FF; // 8 tiles + EMPTY

pub const TILE_NAMES: [&str; 9] = [
    "river", "field", "trunk", "leaves", "city", "city_top", "rock", "rock_top", "empty",
];

type Direction = u8;
const EAST: Direction = 0;
const WEST: Direction = 1;
const NORTHEAST: Direction = 2;
const NORTHWEST: Direction = 3;
const SOUTHWEST: Direction = 4;
const SOUTHEAST: Direction = 5;
const UP: Direction = 6;
const DOWN: Direction = 7;

/// (dq, dr, dlevel, direction). Same table as the original `HEX_3D_DIRECTIONS`.
const DIRS: [(i32, i32, i32, Direction); 8] = [
    (1, 0, 0, EAST),
    (1, -1, 0, NORTHEAST),
    (0, -1, 0, NORTHWEST),
    (-1, 0, 0, WEST),
    (-1, 1, 0, SOUTHWEST),
    (0, 1, 0, SOUTHEAST),
    (0, 0, 1, UP),
    (0, 0, -1, DOWN),
];

const fn opposite(d: Direction) -> Direction {
    match d {
        EAST => WEST,
        WEST => EAST,
        NORTHEAST => SOUTHWEST,
        NORTHWEST => SOUTHEAST,
        SOUTHWEST => NORTHEAST,
        SOUTHEAST => NORTHWEST,
        UP => DOWN,
        _ => UP,
    }
}

const fn bit(t: TileId) -> Mask {
    1 << t
}

const fn at(t: TileId, d: Direction) -> usize {
    (t as usize) * 8 + d as usize
}

/// Adjacency rules: `adjacency[at(tile, dir)]` = tiles allowed next to `tile` in `dir`.
/// Port of `WfcSolver::setup_hexagonal_rules` (see the crate docs for the two fixes).
pub fn rules() -> [Mask; 72] {
    let mut a = [0 as Mask; 72];
    for t in 0..=TILE_COUNT {
        for d in 0..6 {
            a[at(t, d)] = ALL;
        }
    }

    a[at(EMPTY, UP)] = bit(EMPTY);
    a[at(EMPTY, DOWN)] = ALL;

    a[at(RIVER, UP)] = bit(EMPTY);
    a[at(RIVER, DOWN)] = 0;
    for d in 0..6 {
        a[at(RIVER, d)] = (bit(FIELD) | bit(RIVER) | bit(ROCK_TOP))
            & !(bit(CITY) | bit(CITY_TOP) | bit(TRUNK) | bit(LEAVES));
    }

    a[at(FIELD, UP)] = bit(EMPTY);
    a[at(FIELD, DOWN)] = 0;

    a[at(TRUNK, UP)] = bit(TRUNK) | bit(LEAVES) | bit(CITY);
    a[at(TRUNK, DOWN)] = bit(TRUNK);
    for d in 0..6 {
        a[at(TRUNK, d)] &= !bit(RIVER);
    }

    a[at(LEAVES, UP)] = bit(EMPTY);
    a[at(LEAVES, DOWN)] = bit(TRUNK);
    for d in 0..6 {
        a[at(LEAVES, d)] &= !bit(RIVER);
    }

    a[at(CITY, UP)] = bit(CITY) | bit(CITY_TOP);
    a[at(CITY, DOWN)] = bit(CITY) | bit(TRUNK) | bit(ROCK);
    for d in 0..6 {
        a[at(CITY, d)] &= !bit(ROCK);
    }

    a[at(CITY_TOP, UP)] = bit(EMPTY);
    a[at(CITY_TOP, DOWN)] = bit(CITY);
    for d in 0..6 {
        a[at(CITY_TOP, d)] &= !bit(ROCK);
    }

    a[at(ROCK, UP)] = bit(ROCK) | bit(ROCK_TOP) | bit(CITY);
    a[at(ROCK, DOWN)] = bit(ROCK);
    for d in 0..6 {
        a[at(ROCK, d)] &= !(bit(CITY) | bit(CITY_TOP) | bit(RIVER));
    }

    a[at(ROCK_TOP, UP)] = bit(EMPTY);
    a[at(ROCK_TOP, DOWN)] = bit(ROCK);

    a
}

/// Original rule: leaves need a trunk below, so never on the ground.
const fn valid_at_level(t: TileId, level: i32) -> bool {
    !(t == LEAVES && level == 0)
}

/// Axial hex coordinates plus a vertical level.
#[derive(Clone, Copy, Debug, PartialEq, Eq, Hash)]
pub struct Hex {
    pub q: i32,
    pub r: i32,
    pub level: i32,
}

#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum Step {
    /// One cell was collapsed (and constraints propagated).
    Collapsed(usize),
    /// Every cell is decided.
    Complete,
}

#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum WfcError {
    /// A cell ended up with no tile it could take.
    NoValidTiles,
    /// The step budget ran out (repairs kept undoing each other).
    TooManySteps,
}

#[derive(Clone, Copy, Debug, Default, PartialEq, Eq)]
pub struct Stats {
    /// Cells collapsed by a random choice.
    pub steps: u32,
    /// Contradictions repaired by resetting a zone (original `handle_contradiction`).
    pub repairs: u32,
}

const NONE: u32 = u32::MAX;

/// The solver state: one cell per (hex, level), as in the original `WfcController`.
pub struct Wfc {
    adjacency: [Mask; 72],
    hexes: Vec<Hex>,
    neighbors: Vec<[u32; 8]>,
    possible: Vec<Mask>,
    collapse_order: Vec<usize>,
    weights: [f32; TILE_COUNT as usize],
    rng: Rng,
    budget: u32,
    pub stats: Stats,
    /// Cells whose possibilities changed during the last step (for the "propagation" view).
    pub touched: Vec<u32>,
}

impl Wfc {
    /// A hexagonal island of `radius` rings around the centre, `height` levels high
    /// (the original `setup_grid`, with width = length = radius).
    pub fn new(radius: u32, height: u32, seed: u64, weights: [f32; TILE_COUNT as usize]) -> Self {
        let r = radius as i32;
        let mut hexes = Vec::new();
        for q in -r..=r {
            for s in (-r).max(-q - r)..=r.min(-q + r) {
                for level in 0..height as i32 {
                    hexes.push(Hex { q, r: s, level });
                }
            }
        }
        let index: std::collections::HashMap<Hex, u32> = hexes
            .iter()
            .enumerate()
            .map(|(i, h)| (*h, i as u32))
            .collect();
        let neighbors = hexes
            .iter()
            .map(|h| {
                let mut n = [NONE; 8];
                for (dq, dr, dl, dir) in DIRS {
                    let key = Hex {
                        q: h.q + dq,
                        r: h.r + dr,
                        level: h.level + dl,
                    };
                    n[dir as usize] = *index.get(&key).unwrap_or(&NONE);
                }
                n
            })
            .collect();
        let count = hexes.len();
        Self {
            adjacency: rules(),
            hexes,
            neighbors,
            possible: vec![ALL; count],
            collapse_order: Vec::new(),
            weights,
            rng: Rng::new(seed),
            budget: (count as u32).saturating_mul(20).max(1000),
            stats: Stats::default(),
            touched: Vec::new(),
        }
    }

    pub fn len(&self) -> usize {
        self.hexes.len()
    }

    pub fn is_empty(&self) -> bool {
        self.hexes.is_empty()
    }

    pub fn hexes(&self) -> &[Hex] {
        &self.hexes
    }

    /// Remaining possibilities of a cell.
    pub fn possible(&self, cell: usize) -> Mask {
        self.possible[cell]
    }

    /// The tile a cell settled on, if any.
    pub fn tile(&self, cell: usize) -> Option<TileId> {
        let m = self.possible[cell];
        (m.count_ones() == 1).then(|| m.trailing_zeros() as TileId)
    }

    pub fn entropy(&self, cell: usize) -> u8 {
        self.possible[cell].count_ones() as u8
    }

    pub fn is_complete(&self) -> bool {
        self.possible.iter().all(|m| m.count_ones() <= 1)
    }

    fn neighbors(&self, cell: usize) -> impl Iterator<Item = (usize, Direction)> + '_ {
        self.neighbors[cell]
            .iter()
            .enumerate()
            .filter(|(_, n)| **n != NONE)
            .map(|(d, n)| (*n as usize, d as Direction))
    }

    fn set(&mut self, cell: usize, mask: Mask) -> bool {
        if self.possible[cell] == mask {
            return false;
        }
        self.possible[cell] = mask;
        self.touched.push(cell as u32);
        true
    }

    /// One WFC step: pick the lowest-entropy cell, collapse it, propagate.
    pub fn step(&mut self) -> Result<Step, WfcError> {
        self.touched.clear();
        loop {
            if self.budget == 0 {
                return Err(WfcError::TooManySteps);
            }
            self.budget -= 1;

            // First undecided cell with the fewest possibilities (original tie-break: index order).
            let Some(cell) = (0..self.len())
                .filter(|&i| self.entropy(i) > 1)
                .min_by_key(|&i| self.entropy(i))
            else {
                return Ok(Step::Complete);
            };

            let tile = self.choose(cell)?;
            if !self.fits_collapsed_neighbors(cell, tile) {
                // Original: drop that choice and try again.
                let m = self.possible[cell] & !bit(tile);
                self.set(cell, m);
                if m == 0 {
                    return Err(WfcError::NoValidTiles);
                }
                continue;
            }

            self.set(cell, bit(tile));
            self.collapse_order.push(cell);
            self.stats.steps += 1;
            self.propagate_from(cell)?;
            return Ok(Step::Collapsed(cell));
        }
    }

    /// Run until every cell is decided.
    pub fn run(&mut self) -> Result<(), WfcError> {
        while let Step::Collapsed(_) = self.step()? {}
        Ok(())
    }

    fn choose(&mut self, cell: usize) -> Result<TileId, WfcError> {
        let m = self.possible[cell];
        let level = self.hexes[cell].level;
        let choices: Vec<TileId> = (0..TILE_COUNT)
            .filter(|&t| m & bit(t) != 0 && valid_at_level(t, level))
            .collect();
        if choices.is_empty() {
            return Err(WfcError::NoValidTiles);
        }
        let total: f32 = choices
            .iter()
            .map(|&t| self.weights[t as usize].max(0.0))
            .sum();
        if total <= 0.0 {
            return Ok(choices[self.rng.below(choices.len() as u32) as usize]);
        }
        let mut pick = self.rng.unit() as f32 * total;
        for &t in &choices {
            pick -= self.weights[t as usize].max(0.0);
            if pick < 0.0 {
                return Ok(t);
            }
        }
        Ok(*choices.last().unwrap())
    }

    /// Original `check_collapsed_neighbors_compatibility`: both sides must accept each other.
    fn fits_collapsed_neighbors(&self, cell: usize, tile: TileId) -> bool {
        self.neighbors(cell).all(|(n, d)| match self.tile(n) {
            Some(nt) => {
                self.adjacency[at(tile, d)] & bit(nt) != 0
                    && self.adjacency[at(nt, opposite(d))] & bit(tile) != 0
            }
            None => true,
        })
    }

    /// Tiles `neighbor` may keep, seen from `cell` in direction `d`.
    fn compatible(&self, cell: usize, neighbor: usize, d: Direction) -> Mask {
        let from = self.possible[cell];
        let allowed = (0..=TILE_COUNT)
            .filter(|&t| from & bit(t) != 0)
            .fold(0, |acc, t| acc | self.adjacency[at(t, d)]);
        let opp = opposite(d);
        (0..=TILE_COUNT)
            .filter(|&t| self.possible[neighbor] & bit(t) != 0)
            .filter(|&t| self.adjacency[at(t, opp)] & allowed != 0)
            .fold(0, |acc, t| acc | bit(t))
    }

    fn propagate_from(&mut self, start: usize) -> Result<(), WfcError> {
        let mut queue = vec![start];
        while let Some(cell) = queue.pop() {
            let around: Vec<_> = self.neighbors(cell).collect();
            for (n, d) in around {
                let c = self.compatible(cell, n, d);
                if c == 0 && self.possible[n] != 0 {
                    self.repair(n)?;
                } else if self.set(n, self.possible[n] & c) {
                    queue.push(n);
                }
            }
        }
        Ok(())
    }

    /// Original `handle_contradiction`: reset recently collapsed cells within 3 steps of the
    /// failure, then re-propagate from the edge of that zone.
    fn repair(&mut self, failed: usize) -> Result<(), WfcError> {
        self.stats.repairs += 1;
        let mut in_zone = vec![false; self.len()];
        in_zone[failed] = true;
        for dist in 1..=3 {
            for c in self.ring(failed, dist) {
                if self.recently_collapsed(c) {
                    in_zone[c] = true;
                }
            }
        }
        let zone: Vec<usize> = (0..self.len()).filter(|&i| in_zone[i]).collect();
        for &c in &zone {
            self.set(c, ALL);
        }
        self.collapse_order.retain(|c| !in_zone[*c]);
        self.propagate_from_boundary(&zone, &in_zone)
    }

    fn propagate_from_boundary(
        &mut self,
        zone: &[usize],
        in_zone: &[bool],
    ) -> Result<(), WfcError> {
        let mut boundary = vec![false; self.len()];
        for &c in zone {
            for (n, _) in self.neighbors(c) {
                if !in_zone[n] {
                    boundary[n] = true;
                }
            }
        }
        let mut queue: Vec<usize> = (0..self.len()).filter(|&i| boundary[i]).collect();
        let mut visited = vec![false; self.len()];
        while let Some(cell) = queue.pop() {
            if std::mem::replace(&mut visited[cell], true) {
                continue;
            }
            let around: Vec<_> = self.neighbors(cell).collect();
            for (n, d) in around {
                if !in_zone[n] && self.tile(n).is_some() {
                    continue;
                }
                let c = self.compatible(cell, n, d);
                if c == 0 && self.possible[n] != 0 {
                    return Err(WfcError::NoValidTiles);
                }
                if self.set(n, self.possible[n] & c) {
                    queue.push(n);
                }
            }
        }
        Ok(())
    }

    /// Cells exactly `distance` steps away (3D neighbours, like the original).
    fn ring(&self, center: usize, distance: usize) -> Vec<usize> {
        let mut seen = vec![false; self.len()];
        seen[center] = true;
        let mut ring = vec![center];
        for _ in 0..distance {
            let mut next = Vec::new();
            for &c in &ring {
                for (n, _) in self.neighbors(c) {
                    if !std::mem::replace(&mut seen[n], true) {
                        next.push(n);
                    }
                }
            }
            ring = next;
        }
        ring
    }

    fn recently_collapsed(&self, cell: usize) -> bool {
        self.collapse_order
            .iter()
            .rposition(|&c| c == cell)
            .is_some_and(|pos| self.collapse_order.len() - pos <= 100)
    }
}

/// Every pair of decided neighbours that breaks a rule, as (cell, neighbour). Empty = valid world.
pub fn violations(w: &Wfc) -> Vec<(usize, usize)> {
    let mut out = Vec::new();
    for c in 0..w.len() {
        let Some(t) = w.tile(c) else { continue };
        for (n, d) in w.neighbors(c) {
            if let Some(nt) = w.tile(n)
                && w.adjacency[at(t, d)] & bit(nt) == 0
            {
                out.push((c, n));
            }
        }
    }
    out
}

#[cfg(test)]
mod tests;
