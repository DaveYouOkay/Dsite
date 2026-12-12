use super::*;

const EQUAL: [f32; 8] = [1.0; 8];

fn solve(radius: u32, height: u32, seed: u64, weights: [f32; 8]) -> Result<Wfc, WfcError> {
    let mut w = Wfc::new(radius, height, seed, weights);
    w.run().map(|_| w)
}

#[test]
fn grid_has_the_expected_shape() {
    // Hexagon of radius r: 3r(r+1)+1 columns.
    let w = Wfc::new(4, 3, 1, EQUAL);
    assert_eq!(w.len(), (3 * 4 * 5 + 1) * 3);
    let centre = w
        .hexes()
        .iter()
        .position(|h| {
            *h == Hex {
                q: 0,
                r: 0,
                level: 0,
            }
        })
        .unwrap();
    assert_eq!(w.neighbors(centre).count(), 7); // 6 around + up
}

#[test]
fn same_seed_same_world() {
    let a = solve(6, 3, 42, EQUAL).unwrap();
    let b = solve(6, 3, 42, EQUAL).unwrap();
    let c = solve(6, 3, 43, EQUAL).unwrap();
    let tiles = |w: &Wfc| (0..w.len()).map(|i| w.tile(i)).collect::<Vec<_>>();
    assert_eq!(tiles(&a), tiles(&b));
    assert_eq!(a.stats, b.stats);
    assert_ne!(tiles(&a), tiles(&c));
}

#[test]
fn many_seeds_finish_and_respect_the_rules() {
    let mut failures = 0;
    for seed in 0..300 {
        match solve(5, 3, seed, EQUAL) {
            Ok(w) => {
                assert!(w.is_complete(), "seed {seed} not complete");
                assert_eq!(violations(&w), vec![], "seed {seed} breaks a rule");
                for i in 0..w.len() {
                    let t = w.tile(i).expect("every cell decided");
                    if w.hexes()[i].level == 0 {
                        assert_ne!(t, LEAVES, "seed {seed}: leaves on the ground");
                        assert_ne!(t, EMPTY, "seed {seed}: hole in the ground");
                    }
                }
            }
            Err(_) => failures += 1,
        }
    }
    // The Lab retries with the next seed on failure; it must stay rare.
    assert!(failures <= 15, "{failures}/300 seeds failed");
}

#[test]
fn weights_steer_the_world() {
    let count = |weights: [f32; 8], tile: TileId| -> usize {
        (0..20)
            .filter_map(|seed| solve(5, 3, seed, weights).ok())
            .map(|w| (0..w.len()).filter(|&i| w.tile(i) == Some(tile)).count())
            .sum()
    };
    let mut no_city = EQUAL;
    no_city[CITY as usize] = 0.0;
    let mut rivers = EQUAL;
    rivers[RIVER as usize] = 8.0;
    assert!(count(no_city, CITY) * 4 < count(EQUAL, CITY));
    assert!(count(rivers, RIVER) > 2 * count(EQUAL, RIVER));
}

#[test]
fn rule_fix_keeps_rocks_away_from_rivers() {
    let a = rules();
    for d in 0..6 {
        assert_eq!(a[at(ROCK, d)] & (bit(CITY) | bit(CITY_TOP) | bit(RIVER)), 0);
        assert_eq!(a[at(RIVER, d)] & (bit(CITY) | bit(TRUNK)), 0);
    }
}

#[test]
fn rng_is_uniform_enough() {
    let mut r = Rng::new(7);
    let mut buckets = [0u32; 8];
    for _ in 0..80_000 {
        buckets[r.below(8) as usize] += 1;
    }
    assert!(
        buckets.iter().all(|&b| (9_000..11_000).contains(&b)),
        "{buckets:?}"
    );
}

/// `cargo test -p wfc-core --release -- --ignored --nocapture`: failure rate and tile mix.
#[test]
#[ignore]
fn report() {
    for (radius, height) in [(5, 3), (8, 4), (12, 4)] {
        let (mut ok, mut repairs, mut mix) = (0, 0, [0usize; 9]);
        let t = std::time::Instant::now();
        for seed in 0..200 {
            if let Ok(w) = solve(radius, height, seed, EQUAL) {
                ok += 1;
                repairs += w.stats.repairs;
                for i in 0..w.len() {
                    mix[w.tile(i).unwrap() as usize] += 1;
                }
            }
        }
        let total: usize = mix.iter().sum();
        let pct: Vec<String> = TILE_NAMES
            .iter()
            .zip(mix)
            .map(|(n, c)| format!("{n} {:.0}%", 100.0 * c as f64 / total as f64))
            .collect();
        println!(
            "r{radius} h{height}: {ok}/200 ok, {repairs} repairs, {:.2} ms/world | {}",
            t.elapsed().as_secs_f64() * 1000.0 / 200.0,
            pct.join(", ")
        );
    }
}
