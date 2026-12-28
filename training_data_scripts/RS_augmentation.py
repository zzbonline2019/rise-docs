#!/usr/bin/env python3
"""
Stage 2: SNP resampling augmentation (RS1 / RS2) and 5% allele-flip versions.

Generates four HDF5 directories under OUTDIR:
  RS1, RS2          two independent subsets of 1,240,000 SNPs sampled proportionally
                    across chromosomes (default random seeds 274 and 411)
  RS1-E5, RS2-E5    error-augmented counterparts with a 5% single-allele flip rate

Prerequisite input:
  SRC_H5 directory (default ./input/sim_sample_WG_h5) containing whole-genome
  simulated genotypes as chromosome_1.h5 ... chromosome_22.h5 with datasets:
  positions, genetic_distances, sample_names, genotype_probabilities.

Safety and reproducibility:
  - Never overwrites an existing output HDF5 file (raises FileExistsError).
  - Sampling seeds, error seeds, and flip logic are identical to the original script.
"""

import argparse
import os

import h5py
import numpy as np

CHROMS = list(range(1, 23))


def allocate_sites(chrom_sites, target_sites=1_240_000):
    """Allocate target_sites across chromosomes proportionally to site counts."""
    total = sum(chrom_sites.values())
    allocations = {}
    remaining = target_sites
    for i, chrom in enumerate(CHROMS):
        count = remaining if i == len(CHROMS) - 1 else round(
            target_sites * chrom_sites[chrom] / total
        )
        allocations[chrom] = min(count, chrom_sites[chrom], remaining)
        remaining -= allocations[chrom]
    return allocations


def flip_single_allele(gp, rng, error_rate=0.05):
    """Introduce allele-flip errors by replacing GP with a one-hot alternate state."""
    out = np.array(gp, dtype=np.float32, copy=True)
    flat = out.reshape(-1, 3)
    selected = rng.random(len(flat)) < error_rate
    current = flat[selected].argmax(axis=1)
    choice = rng.random(int(selected.sum())) < 0.5
    updated = np.where(current == 1, choice.astype(np.int64) * 2, 1)
    updated_gp = np.zeros((len(updated), 3), dtype=np.float32)
    updated_gp[np.arange(len(updated)), updated] = 1.0
    flat[selected] = updated_gp
    return out


def create_output(path, names, positions, distances, n_samples):
    if os.path.exists(path):
        raise FileExistsError(f"Refusing to overwrite {path}")
    with h5py.File(path, "w") as out:
        out.create_dataset("sample_names", data=names)
        out.create_dataset("positions", data=positions.astype(np.int32))
        out.create_dataset("genetic_distances", data=distances.astype(np.float32))
        out.create_dataset(
            "genotype_probabilities",
            shape=(n_samples, len(positions), 3), dtype=np.float32,
            chunks=(1, min(1000, len(positions)), 3), compression="gzip",
        )


def parse_args():
    parser = argparse.ArgumentParser(
        description="Build RS1/RS2 and 5% error-augmented (E5) HDF5 datasets."
    )
    parser.add_argument("--src-h5", default="./input/sim_sample_WG_h5",
                        help="Input whole-genome HDF5 directory (chromosome_1..22.h5)")
    parser.add_argument("--outdir", default="./output/RS_augmentation",
                        help="Output parent directory for RS1/RS2/RS1-E5/RS2-E5")
    parser.add_argument("--target-sites", type=int, default=1_240_000,
                        help="Number of SNPs per RS set (default: 1,240,000)")
    parser.add_argument("--seeds", type=int, nargs=2, default=[274, 411],
                        help="Sampling seeds for RS1 and RS2 (default: 274 411)")
    parser.add_argument("--error-rate", type=float, default=0.05,
                        help="Single-allele error rate for E5 sets (default: 0.05)")
    parser.add_argument("--error-seed", type=int, default=123,
                        help="Base seed for error generation (default: 123)")
    parser.add_argument("--sample-block", type=int, default=8,
                        help="Samples processed per I/O block (default: 8)")
    return parser.parse_args()


def main():
    args = parse_args()
    chrom_sites = {}
    for chrom in CHROMS:
        with h5py.File(os.path.join(args.src_h5, f"chromosome_{chrom}.h5"), "r") as src:
            chrom_sites[chrom] = len(src["positions"])
    allocations = allocate_sites(chrom_sites, args.target_sites)

    sampled = {}
    for set_index, seed in enumerate(args.seeds):
        rng = np.random.RandomState(seed)
        for chrom in CHROMS:
            sampled[set_index, chrom] = np.sort(
                rng.choice(chrom_sites[chrom], allocations[chrom], replace=False)
            )

    with h5py.File(os.path.join(args.src_h5, "chromosome_1.h5"), "r") as src:
        names = src["sample_names"][:]
    n_samples = len(names)

    for chrom in CHROMS:
        src_path = os.path.join(args.src_h5, f"chromosome_{chrom}.h5")
        for set_index, name in enumerate(("RS1", "RS2")):
            indices = sampled[set_index, chrom]
            with h5py.File(src_path, "r") as src:
                positions = src["positions"][:][indices]
                distances = src["genetic_distances"][:][indices]

            original_path = os.path.join(args.outdir, name, f"chromosome_{chrom}.h5")
            error_path = os.path.join(args.outdir, f"{name}-E5", f"chromosome_{chrom}.h5")
            os.makedirs(os.path.dirname(original_path), exist_ok=True)
            os.makedirs(os.path.dirname(error_path), exist_ok=True)
            create_output(original_path, names, positions, distances, n_samples)
            create_output(error_path, names, positions, distances, n_samples)

            error_rng = np.random.default_rng(
                args.error_seed + 100 * set_index + chrom
            )
            with h5py.File(src_path, "r") as src, \
                    h5py.File(original_path, "r+") as original, \
                    h5py.File(error_path, "r+") as error:
                source_gp = src["genotype_probabilities"]
                for start in range(0, n_samples, args.sample_block):
                    stop = min(start + args.sample_block, n_samples)
                    gp = source_gp[start:stop, indices, :]
                    original["genotype_probabilities"][start:stop] = gp
                    error["genotype_probabilities"][start:stop] = flip_single_allele(
                        gp, error_rng, args.error_rate
                    )
            print(f"{name} chromosome {chrom}: {len(indices):,} sites")


if __name__ == "__main__":
    main()
