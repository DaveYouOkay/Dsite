//! WebAssembly face of `wfc-core` for the WFC Lab. Data crosses the boundary as typed arrays
//! (one value per cell), never JSON, so drawing a step costs almost nothing.

use wasm_bindgen::prelude::*;
use wfc_core::{Step, TILE_COUNT, Wfc};

/// Returned by `step()` / `run()`.
pub const PROGRESS: u8 = 0;
pub const COMPLETE: u8 = 1;
pub const FAILED: u8 = 2;

/// Cell value in `tiles()` while it is still undecided.
pub const UNDECIDED: u8 = 255;

#[wasm_bindgen]
pub struct World {
    wfc: Wfc,
    last: i32,
    done: bool,
}

#[wasm_bindgen]
impl World {
    /// `seed` is a u32 so JavaScript can pass a plain number. `weights`: one per tile (8).
    #[wasm_bindgen(constructor)]
    pub fn new(radius: u32, height: u32, seed: u32, weights: &[f32]) -> World {
        let mut w = [1.0f32; TILE_COUNT as usize];
        for (slot, v) in w.iter_mut().zip(weights) {
            *slot = *v;
        }
        World {
            wfc: Wfc::new(radius.clamp(1, 20), height.clamp(1, 6), seed as u64, w),
            last: -1,
            done: false,
        }
    }

    /// One collapse + propagation. Returns 0 (progress), 1 (complete) or 2 (failed).
    pub fn step(&mut self) -> u8 {
        if self.done {
            return COMPLETE;
        }
        match self.wfc.step() {
            Ok(Step::Collapsed(cell)) => {
                self.last = cell as i32;
                PROGRESS
            }
            Ok(Step::Complete) => {
                self.done = true;
                COMPLETE
            }
            Err(_) => FAILED,
        }
    }

    /// Solve to the end.
    pub fn run(&mut self) -> u8 {
        loop {
            match self.step() {
                PROGRESS => continue,
                other => return other,
            }
        }
    }

    #[wasm_bindgen(getter)]
    pub fn length(&self) -> usize {
        self.wfc.len()
    }

    /// Per cell: tile id (0–7, 8 = empty air), or 255 while undecided.
    pub fn tiles(&self) -> Vec<u8> {
        (0..self.wfc.len())
            .map(|i| self.wfc.tile(i).unwrap_or(UNDECIDED))
            .collect()
    }

    /// Per cell: number of tiles still possible (1 = decided).
    pub fn entropy(&self) -> Vec<u8> {
        (0..self.wfc.len()).map(|i| self.wfc.entropy(i)).collect()
    }

    /// Per cell: q, r, level (3 values per cell).
    pub fn coords(&self) -> Vec<i32> {
        self.wfc
            .hexes()
            .iter()
            .flat_map(|h| [h.q, h.r, h.level])
            .collect()
    }

    /// Cells changed by the last step (the propagation wave).
    pub fn touched(&self) -> Vec<u32> {
        self.wfc.touched.clone()
    }

    /// Cell collapsed by the last step, or -1.
    #[wasm_bindgen(getter)]
    pub fn last(&self) -> i32 {
        self.last
    }

    #[wasm_bindgen(getter)]
    pub fn steps(&self) -> u32 {
        self.wfc.stats.steps
    }

    #[wasm_bindgen(getter)]
    pub fn repairs(&self) -> u32 {
        self.wfc.stats.repairs
    }
}
