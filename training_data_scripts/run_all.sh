#!/usr/bin/env bash
# Run the complete training-data preparation pipeline in order.
# Prerequisites before running:
#   1. Prepare all required files under INPUT_DIR (see README.md for the input tree).
#   2. Prepare whole-genome simulated genotype HDF5 files under
#      INPUT_DIR/sim_sample_WG_h5 (chromosome_1.h5 ... chromosome_22.h5) before step 2.
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"

echo "[1/5] Pedigree simulation and ori-1240k extraction..."
bash "$SCRIPT_DIR/pedigree_and_1240k.sh"

echo "[2/5] RS1/RS2 SNP resampling and 5% error augmentation..."
python3 "$SCRIPT_DIR/RS_augmentation.py" "$@"

echo "[3/5] Low-coverage read simulation (NGSNGS)..."
bash "$SCRIPT_DIR/low_coverage_simulation.sh"

echo "[4/5] Read processing and ATLAS likelihood calling..."
bash "$SCRIPT_DIR/low_coverage_process.sh"

echo "[5/5] GLIMPSE2 imputation and 1240K subsetting..."
bash "$SCRIPT_DIR/low_coverage_imputation.sh"

echo "All data-preparation stages finished. Convert resulting VCFs to model HDF5 with rise-prepare."
